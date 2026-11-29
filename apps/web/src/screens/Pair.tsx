import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { resolveStartPath, type DeviceSession } from '@ev/core';
import { api, ApiError } from '../lib/api.ts';
import { APP_VERSION, runtime } from '../lib/runtime.ts';
import { Button, Card, Screen, inputCls } from '../ui/kit.tsx';

const ERRORS: Record<string, string> = {
  invalid_or_expired_code: 'הקוד שגוי, כבר שומש או שפג תוקפו. בקשו מהמנהל קוד חדש.',
  rate_limited: 'יותר מדי ניסיונות. נסו שוב בעוד דקה.',
};

/**
 * Device pairing. The manager's QR encodes `<origin>/pair?t=<token>` so scanning it with the
 * device's own camera app opens this screen and pairs in one step. The 6-digit code is the fallback.
 */
export function Pair() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const tried = useRef(false);

  async function pair(body: { code?: string; token?: string }) {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ deviceToken: string; session: DeviceSession }>('POST', '/pair', {
        ...body,
        appVersion: APP_VERSION,
        userAgent: navigator.userAgent,
      });
      await runtime.paired(r.deviceToken, r.session);
      nav(resolveStartPath(r.session.device), { replace: true });
    } catch (e) {
      setError(e instanceof ApiError ? (ERRORS[e.code] ?? 'הצימוד נכשל.') : 'אין חיבור לשרת. בדקו את הרשת ונסו שוב.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const t = params.get('t');
    if (t && !tried.current) {
      tried.current = true;
      void pair({ token: t });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  return (
    <Screen className="flex items-center justify-center">
      <Card className="w-full max-w-md">
        <h1 className="text-2xl font-semibold">צימוד מכשיר</h1>
        <p className="mt-2 text-muted">
          המנהל יוצר את המכשיר בלוח הניהול ומקבל קוד. סרקו את קוד ה-QR במצלמה של המכשיר, או הקלידו כאן את 6 הספרות.
        </p>
        <form
          className="mt-6 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (/^\d{6}$/.test(code)) void pair({ code });
          }}
        >
          <input
            className={`${inputCls} text-center text-3xl tracking-[0.5em] tabular-nums`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            dir="ltr"
            aria-label="קוד צימוד"
            placeholder="••••••"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          <Button size="lg" disabled={busy || code.length !== 6}>
            {busy ? 'מצמד…' : 'צמד מכשיר'}
          </Button>
          {'BarcodeDetector' in window && (
            <Button type="button" variant="secondary" onClick={() => setScanning((s) => !s)}>
              {scanning ? 'סגור מצלמה' : 'סרוק QR במצלמה'}
            </Button>
          )}
        </form>
        {scanning && <QrScanner onToken={(t) => { setScanning(false); void pair({ token: t }); }} />}
        {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 p-3 text-danger">{error}</p>}
        <a href="/check" className="mt-6 block text-sm text-muted underline">בדיקת תאימות המכשיר</a>
      </Card>
    </Screen>
  );
}

function QrScanner({ onToken }: { onToken: (t: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let stop = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
        // @ts-expect-error BarcodeDetector is not in lib.dom yet
        const det = new window.BarcodeDetector({ formats: ['qr_code'] });
        while (!stop) {
          const codes: { rawValue: string }[] = await det.detect(video.current);
          const raw = codes[0]?.rawValue;
          if (raw) {
            const t = (() => {
              try {
                return new URL(raw).searchParams.get('t');
              } catch {
                return null;
              }
            })();
            if (t) return cb.current(t);
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch {
        setErr('לא ניתן לפתוח את המצלמה. הקלידו את הקוד במקום.');
      }
    })();
    return () => {
      stop = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-line">
      {err ? <p className="p-3 text-warn">{err}</p> : <video ref={video} className="aspect-square w-full object-cover" muted playsInline />}
    </div>
  );
}
