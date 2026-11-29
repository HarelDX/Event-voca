import type { Device, Permission, WorkstationPurpose } from './types.ts';

export interface WorkspaceDef {
  purpose: WorkstationPurpose;
  path: string;
  label: string; // Hebrew label
  /** Permission an employee needs to operate this workspace. */
  requires: Permission | null;
}

export const WORKSPACES: Record<WorkstationPurpose, WorkspaceDef> = {
  pos: { purpose: 'pos', path: '/ws/pos', label: 'קופה', requires: 'pos.sell' },
  waiter: { purpose: 'waiter', path: '/ws/waiter', label: 'מלצר', requires: 'orders.create' },
  kitchen: { purpose: 'kitchen', path: '/ws/kitchen', label: 'מטבח', requires: 'kitchen.bump' },
  bar: { purpose: 'bar', path: '/ws/bar', label: 'בר', requires: 'kitchen.bump' },
  hostess: { purpose: 'hostess', path: '/ws/hostess', label: 'קבלת אורחים', requires: 'guests.checkin' },
  cleaning: { purpose: 'cleaning', path: '/ws/cleaning', label: 'ניקיון והכנה', requires: 'cleaning.tasks' },
  customer_display: { purpose: 'customer_display', path: '/ws/customer', label: 'תצוגת לקוח', requires: null },
  manager: { purpose: 'manager', path: '/manage', label: 'ניהול', requires: 'devices.manage' },
  bridge: { purpose: 'bridge', path: '/ws/bridge', label: 'גשר מקומי', requires: null },
};

export const UNPAIRED_PATHS = ['/pair', '/check', '/manage'];

/** Where a registered device should land on startup. Unregistered → pairing. */
export function resolveStartPath(device: Pick<Device, 'purpose' | 'status'> | null): string {
  if (!device || device.status !== 'active') return '/pair';
  return WORKSPACES[device.purpose].path;
}

/**
 * Kiosk guard: in dedicated mode a device may only navigate inside its own workspace
 * (plus the lock/login screen). Returns the path to actually render.
 */
export function guardNavigation(
  device: Pick<Device, 'purpose' | 'status' | 'kioskMode'> | null,
  requestedPath: string,
): string {
  const home = resolveStartPath(device);
  if (!device || device.status !== 'active') {
    // Unpaired browsers may pair, run the compatibility check, or open the manager portal
    // (an owner signs in with their own credentials from any browser to register the first devices).
    return UNPAIRED_PATHS.some((p) => requestedPath === p || requestedPath.startsWith(p + '/')) ? requestedPath : '/pair';
  }
  if (!device.kioskMode) return requestedPath;
  if (requestedPath === home || requestedPath.startsWith(home + '/') || requestedPath.startsWith('/lock')) {
    return requestedPath;
  }
  return home;
}

/** Workstation configuration never grants permissions – the employee must hold them. */
export function canOperate(purpose: WorkstationPurpose, employeePermissions: readonly Permission[]): boolean {
  const req = WORKSPACES[purpose].requires;
  return req === null || employeePermissions.includes(req);
}
