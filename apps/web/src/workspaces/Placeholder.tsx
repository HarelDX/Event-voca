import { WORKSPACES } from '@ev/core';
import { useRuntime } from '../lib/hooks.ts';
import { Card } from '../ui/kit.tsx';

export default function Placeholder() {
  const { session } = useRuntime();
  const d = session?.device;
  if (!d) return null;
  return (
    <Card className="mx-auto mt-10 max-w-xl text-center">
      <h2 className="text-xl font-semibold">מרחב {WORKSPACES[d.purpose].label}</h2>
      <p className="mt-2 text-muted">המכשיר רשום ופעיל. מרחב העבודה הזה ייבנה בפיצ'ר ייעודי.</p>
    </Card>
  );
}
