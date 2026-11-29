import { useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api.ts';
import { useRuntime } from '../lib/hooks.ts';
import { runtime } from '../lib/runtime.ts';
import { Button, Card, Screen } from '../ui/kit.tsx';

/**
 * Employee sign-in on a paired workstation. The workstation decides *what opens*;
 * the employee's PIN decides *what they may do*.
 */
export function Lock({ title }: { title: string }) {
  const { online } = useRuntime();
  const [staff, setStaff] = useState<{ id: string; name: string }[]>([]);
  const [who, setWho] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ id: string; name: string }[]>('GET', '/auth/employees').then(setStaff, () => setError('לא ניתן לטעון את רשימת העובדים.'));
  }, [online]);

  async function submit(p: string) {
    if (!who) return;
    setBusy(true);
    setError(null);
    try {
      await runtime.login(who, p);
    } catch (e) {
      setPin('');
      const code = e instanceof ApiError ? e.code : 'network';
      setError(
        code === 'locked' ? 'נחסם זמנית אחרי ניסיונות שגויים. נסו בעוד 5 דקות.' : code === 'network' ? 'אין חיבור לשרת.' : 'קוד שגוי.',
      );
    } finally {
      setBusy(false);
    }
  }

  function press(d: string) {
    const next = (pin + d).slice(0, 8);
    setPin(next);
    if (next.length === 4) void submit(next);
  }

  return (
    <Screen className="flex items-center justify-center">
      <Card className="w-full max-w-lg">
        <p className="text-sm text-muted">{title}</p>
        <h1 className="mt-1 text-2xl font-semibold">{who ? staff.find((s) => s.id === who)?.name : 'מי עובד/ת כאן?'}</h1>
        {!who ? (
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {staff.map((s) => (
              <Button key={s.id} variant="secondary" size="lg" onClick={() => setWho(s.id)}>
                {s.name}
              </Button>
            ))}
          </div>
        ) : (
          <>
            <div className="my-5 flex justify-center gap-3" dir="ltr" aria-label="קוד אישי">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`size-4 rounded-full ${i < pin.length ? 'bg-accent' : 'bg-surface-2 border border-line'}`} />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2" dir="ltr">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <Button key={d} variant="secondary" size="lg" disabled={busy} onClick={() => press(d)} className="text-2xl">
                  {d}
                </Button>
              ))}
              <Button variant="ghost" size="lg" onClick={() => { setWho(null); setPin(''); setError(null); }}>
                חזרה
              </Button>
              <Button variant="secondary" size="lg" disabled={busy} onClick={() => press('0')} className="text-2xl">
                0
              </Button>
              <Button variant="ghost" size="lg" onClick={() => setPin((p) => p.slice(0, -1))} aria-label="מחק">
                ⌫
              </Button>
            </div>
          </>
        )}
        {error && <p role="alert" className="mt-4 text-center text-danger">{error}</p>}
      </Card>
    </Screen>
  );
}
