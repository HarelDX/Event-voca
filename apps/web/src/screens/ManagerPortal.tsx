import { useRuntime } from '../lib/hooks.ts';
import { Card, Screen } from '../ui/kit.tsx';
import { WorkstationShell } from './WorkstationShell.tsx';

/**
 * /manage – reachable from a paired manager workstation *or* from any browser where the owner
 * signs in with their own credentials (needed to register the very first devices).
 * The device-management feature replaces this placeholder with the real console.
 */
export function ManagerPortal() {
  const { session } = useRuntime();
  if (session?.device) return <WorkstationShell />;
  return (
    <Screen>
      <Card className="mx-auto max-w-md">פורטל ניהול – ייבנה בפיצ'ר ניהול מכשירים.</Card>
    </Screen>
  );
}
