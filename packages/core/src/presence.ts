import type { Device } from './types.ts';

export const HEARTBEAT_INTERVAL_MS = 30_000;
/** A device is considered offline after missing ~3 heartbeats. */
export const OFFLINE_AFTER_MS = 95_000;

export type Presence = 'online' | 'offline' | 'never' | 'revoked';

export function presenceOf(device: Pick<Device, 'status' | 'lastSeenAt'>, now: number = Date.now()): Presence {
  if (device.status === 'revoked') return 'revoked';
  if (!device.lastSeenAt) return 'never';
  return now - Date.parse(device.lastSeenAt) <= OFFLINE_AFTER_MS ? 'online' : 'offline';
}

/** Compare dotted versions: returns <0, 0, >0 */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function needsUpdate(current: string | null, minVersion: string): boolean {
  return !current || compareVersions(current, minVersion) < 0;
}
