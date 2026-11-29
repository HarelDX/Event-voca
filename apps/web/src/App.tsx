import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { guardNavigation, resolveStartPath } from '@ev/core';
import { useRuntime } from './lib/hooks.ts';
import { Check } from './screens/Check.tsx';
import { ManagerPortal } from './screens/ManagerPortal.tsx';
import { Pair } from './screens/Pair.tsx';
import { WorkstationShell } from './screens/WorkstationShell.tsx';
import { Card, Screen } from './ui/kit.tsx';

/** Enforces: unpaired → /pair, kiosk devices stay inside their workspace. */
function Guard() {
  const { session, revoked } = useRuntime();
  const loc = useLocation();
  const nav = useNavigate();
  const device = session?.device ?? null;
  useEffect(() => {
    const target = guardNavigation(device, loc.pathname);
    if (target !== loc.pathname) nav(target, { replace: true });
  }, [device, loc.pathname, nav]);
  if (revoked && loc.pathname.startsWith('/pair'))
    return (
      <div className="px-4 pt-4">
        <Card className="mx-auto max-w-md border-danger/40 text-danger">הגישה של המכשיר בוטלה על ידי המנהל. הנתונים המקומיים נמחקו.</Card>
      </div>
    );
  return null;
}

function Home() {
  const { session } = useRuntime();
  return <Navigate to={resolveStartPath(session?.device ?? null)} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Guard />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/pair" element={<Pair />} />
        <Route path="/check" element={<Check />} />
        <Route path="/ws/*" element={<WorkstationShell />} />
        <Route path="/manage/*" element={<ManagerPortal />} />
        <Route path="/lock" element={<WorkstationShell />} />
        <Route
          path="*"
          element={
            <Screen>
              <Card>הדף לא נמצא.</Card>
            </Screen>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
