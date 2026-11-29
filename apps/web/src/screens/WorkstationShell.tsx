import { Suspense } from 'react';
import { canOperate, WORKSPACES } from '@ev/core';
import { useRuntime } from '../lib/hooks.ts';
import { runtime } from '../lib/runtime.ts';
import { Badge, Button, Card, Dot, Screen } from '../ui/kit.tsx';
import { NO_LOGIN_PURPOSES, WORKSPACE_COMPONENTS } from '../workspaces/registry.tsx';
import { Lock } from './Lock.tsx';

/**
 * Frame around every workstation: status bar (connection, pending sync, employee),
 * employee sign-in gate, and permission check. The workspace itself fills the rest.
 */
export function WorkstationShell() {
  const s = useRuntime();
  const device = s.session?.device;
  if (!device) return null;
  const def = WORKSPACES[device.purpose];
  const Workspace = WORKSPACE_COMPONENTS[device.purpose];
  const needsLogin = !NO_LOGIN_PURPOSES.includes(device.purpose);

  if (needsLogin && !s.employee) return <Lock title={`${device.name} · ${def.label}`} />;

  const allowed = !needsLogin || canOperate(device.purpose, s.employee!.permissions);
  return (
    <div className="flex h-full flex-col">
      <StatusBar />
      <main className="min-h-0 flex-1 overflow-auto">
        {allowed ? (
          <Suspense fallback={<div className="p-8 text-muted">טוען…</div>}>
            <Workspace />
          </Suspense>
        ) : (
          <Screen>
            <Card className="mx-auto max-w-md text-center">
              <h2 className="text-xl font-semibold">אין הרשאה</h2>
              <p className="mt-2 text-muted">ל-{s.employee!.name} אין הרשאה לעבוד בעמדת {def.label}.</p>
              <Button className="mt-4" variant="secondary" onClick={() => void runtime.logout()}>החלפת עובד</Button>
            </Card>
          </Screen>
        )}
      </main>
    </div>
  );
}

export function StatusBar() {
  const s = useRuntime();
  const d = s.session?.device;
  if (!d) return null;
  const conn = !s.online ? (['danger', 'אין חיבור'] as const) : s.realtime ? (['ok', 'מחובר'] as const) : (['warn', 'מתחבר…'] as const);
  return (
    <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-2 text-sm">
      <span className="font-semibold">{d.name}</span>
      <span className="text-muted">{WORKSPACES[d.purpose].label}</span>
      <span className="ms-auto flex items-center gap-2">
        <Badge tone={conn[0]}>
          <Dot tone={conn[0]} />
          {conn[1]}
        </Badge>
        {s.pendingMutations > 0 && <Badge tone="warn">{s.pendingMutations} ממתינות לסנכרון</Badge>}
        {s.updateAvailable && <Badge tone="info">עדכון יותקן בזמן שקט</Badge>}
        {s.employee && (
          <Button variant="ghost" className="min-h-9" onClick={() => void runtime.logout()}>
            {s.employee.name} · יציאה
          </Button>
        )}
      </span>
    </header>
  );
}
