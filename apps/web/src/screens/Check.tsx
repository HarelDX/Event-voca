import { useEffect, useState } from 'react';
import { Badge, Card, Screen, type Tone } from '../ui/kit.tsx';

/** Device compatibility check – implements section 7 of docs/hardware-standard.md. */
type Level = 'required' | 'optional';
interface CheckItem { id: string; label: string; level: Level; ok: boolean; note?: string }

function chromeVersion(): number | null {
  const m = navigator.userAgent.match(/(?:Chrome|CriOS|Edg)\/(\d+)/);
  return m ? Number(m[1]) : null;
}

export function runChecks(): CheckItem[] {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const cv = chromeVersion();
  const nav = navigator as Navigator & { usb?: unknown; serial?: unknown };
  return [
    { id: 'sw', label: 'Service Worker (עבודה אופליין ועדכונים)', level: 'required', ok: 'serviceWorker' in navigator },
    { id: 'idb', label: 'אחסון מקומי (IndexedDB)', level: 'required', ok: 'indexedDB' in window },
    { id: 'ws', label: 'WebSocket (סנכרון בזמן אמת)', level: 'required', ok: 'WebSocket' in window },
    { id: 'crypto', label: 'הצפנה בדפדפן', level: 'required', ok: !!globalThis.crypto?.randomUUID },
    {
      id: 'browser',
      label: 'גרסת דפדפן',
      level: 'required',
      ok: isIOS || cv === null || cv >= 120,
      note: cv ? `Chromium ${cv}` : isIOS ? 'Safari / iPadOS' : 'דפדפן אחר',
    },
    { id: 'touch', label: 'מסך מגע', level: 'optional', ok: navigator.maxTouchPoints > 0 },
    { id: 'camera', label: 'מצלמה (סריקת QR)', level: 'optional', ok: !!navigator.mediaDevices?.getUserMedia },
    { id: 'barcode', label: 'זיהוי ברקוד מובנה', level: 'optional', ok: 'BarcodeDetector' in window },
    { id: 'usb', label: 'WebUSB (מדפסת USB ישירה)', level: 'optional', ok: !!nav.usb, note: isIOS ? 'לא זמין ב-iPad – השתמשו במדפסת רשת' : undefined },
    { id: 'serial', label: 'Web Serial (סורק/מסוף סריאלי)', level: 'optional', ok: !!nav.serial },
    { id: 'standalone', label: 'מותקן כאפליקציה', level: 'optional', ok: matchMedia('(display-mode: standalone)').matches },
  ];
}

export function Check() {
  const [items, setItems] = useState<CheckItem[]>([]);
  const [clockSkew, setClockSkew] = useState<number | null>(null);
  useEffect(() => {
    setItems(runChecks());
    const t0 = Date.now();
    fetch('/api/health').then((r) => {
      const d = r.headers.get('date');
      if (d) setClockSkew(Math.round((Date.parse(d) - (t0 + Date.now()) / 2) / 1000));
    }, () => setClockSkew(null));
  }, []);
  const failedRequired = items.some((i) => i.level === 'required' && !i.ok);
  const limited = items.some((i) => i.level === 'optional' && !i.ok);
  const [tone, verdict]: [Tone, string] = failedRequired
    ? ['danger', 'לא תואם']
    : limited
      ? ['warn', 'תואם עם מגבלות']
      : ['ok', 'תואם במלואו'];
  return (
    <Screen className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold">בדיקת תאימות מכשיר</h1>
      <p className="mt-2"><Badge tone={tone}>{verdict}</Badge></p>
      <Card className="mt-4 divide-y divide-line p-0">
        {items.map((i) => (
          <div key={i.id} className="flex items-center justify-between gap-3 px-5 py-3">
            <div>
              <div>{i.label}</div>
              {i.note && <div className="text-xs text-muted">{i.note}</div>}
            </div>
            <Badge tone={i.ok ? 'ok' : i.level === 'required' ? 'danger' : 'muted'}>{i.ok ? 'זמין' : i.level === 'required' ? 'חסר' : 'לא זמין'}</Badge>
          </div>
        ))}
        <div className="flex items-center justify-between px-5 py-3">
          <div>שעון המכשיר מול השרת</div>
          <Badge tone={clockSkew === null ? 'muted' : Math.abs(clockSkew) > 60 ? 'warn' : 'ok'}>
            {clockSkew === null ? 'לא נבדק' : `${clockSkew} שנ׳`}
          </Badge>
        </div>
      </Card>
      <a href="/pair" className="mt-6 inline-block text-accent underline">המשך לצימוד</a>
    </Screen>
  );
}
