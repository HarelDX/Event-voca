// Shared domain types for Part 20 – hardware independence & workstation management.

export type ID = string;
export type ISODate = string;

// ---------- Organization ----------
export interface Branch { id: ID; name: string }
export interface Department { id: ID; branchId: ID; name: string }
/** Room / hall. A venue may have up to 16 (or more) rooms running events simultaneously. */
export interface Room { id: ID; branchId: ID; name: string }

// ---------- Devices ----------
export const WORKSTATION_PURPOSES = [
  'pos',
  'waiter',
  'kitchen',
  'bar',
  'hostess',
  'cleaning',
  'customer_display',
  'manager',
  'bridge',
] as const;
export type WorkstationPurpose = (typeof WORKSTATION_PURPOSES)[number];

export const DEVICE_KINDS = [
  'pos_terminal',
  'android_handheld',
  'android_tablet',
  'ipad',
  'smartphone',
  'desktop',
  'kitchen_display',
  'customer_display',
  'bridge',
] as const;
export type DeviceKind = (typeof DEVICE_KINDS)[number];

export type DeviceStatus = 'pending' | 'active' | 'revoked';

export interface Device {
  id: ID;
  name: string;
  kind: DeviceKind;
  purpose: WorkstationPurpose;
  branchId: ID;
  departmentId: ID | null;
  roomId: ID | null;
  /** Kitchen station this screen serves (purpose kitchen/bar). */
  kitchenStationId: ID | null;
  assignedEmployeeId: ID | null;
  printerId: ID | null;
  paymentTerminalId: ID | null;
  /** Dedicated (kiosk) mode: device stays locked to its workspace. */
  kioskMode: boolean;
  status: DeviceStatus;
  lastSeenAt: ISODate | null;
  appVersion: string | null;
  userAgent: string | null;
  createdAt: ISODate;
  revokedAt: ISODate | null;
}

/** Fields a manager may edit on a device. */
export type DeviceConfigPatch = Partial<
  Pick<
    Device,
    | 'name'
    | 'kind'
    | 'purpose'
    | 'branchId'
    | 'departmentId'
    | 'roomId'
    | 'kitchenStationId'
    | 'assignedEmployeeId'
    | 'printerId'
    | 'paymentTerminalId'
    | 'kioskMode'
  >
>;

export interface PairingCode {
  code: string; // 6 digits, human-typable
  token: string; // long random token for QR
  deviceId: ID;
  expiresAt: ISODate;
}

// ---------- Peripherals ----------
export type PrinterConnection =
  | 'cloud_prnt' // printer polls the server (Star CloudPRNT / Epson Server Direct Print)
  | 'bridge_escpos' // network ESC/POS via local bridge (port 9100)
  | 'webusb' // direct from Chromium device
  | 'system'; // OS print dialog
export type PrinterRole = 'receipt' | 'kitchen' | 'bar' | 'label' | 'document';

export interface Printer {
  id: ID;
  name: string;
  branchId: ID;
  role: PrinterRole;
  connection: PrinterConnection;
  /** host:port for bridge_escpos, device serial for cloud_prnt, etc. */
  address: string | null;
  bridgeDeviceId: ID | null;
  paperWidthMm: 58 | 80;
  fallbackPrinterId: ID | null;
  hasCashDrawer: boolean;
  status: 'ok' | 'error' | 'offline' | 'unknown';
  lastError: string | null;
}

export type PaymentIntegrationLevel = 'cloud_api' | 'bridge_ecr' | 'standalone';
export interface PaymentTerminal {
  id: ID;
  name: string;
  branchId: ID;
  /** Adapter id from the approved provider registry, e.g. "mock", "standalone". */
  provider: string;
  integration: PaymentIntegrationLevel;
  /** Provider-side terminal identifier. */
  externalId: string | null;
  bridgeDeviceId: ID | null;
  status: 'ok' | 'error' | 'offline' | 'unknown';
}

// ---------- Employees ----------
export type Permission =
  | 'devices.manage'
  | 'pos.sell'
  | 'pos.discount'
  | 'pos.void'
  | 'payments.charge'
  | 'payments.refund'
  | 'orders.create'
  | 'kitchen.bump'
  | 'guests.checkin'
  | 'cleaning.tasks'
  | 'print.reprint'
  | 'reports.view';

export interface Employee {
  id: ID;
  name: string;
  branchId: ID;
  roles: string[];
  permissions: Permission[];
  active: boolean;
}

// ---------- Sync ----------
export interface ChangeEvent {
  seq: number;
  entity: string;
  entityId: ID;
  op: 'upsert' | 'delete';
  data: unknown;
  at: ISODate;
}

export interface MutationEnvelope<T = unknown> {
  idempotencyKey: string;
  type: string;
  payload: T;
  createdAt: ISODate;
  /** Employee who performed the action (authenticated on device). */
  employeeId?: ID | null;
}

export interface MutationResult<R = unknown> {
  idempotencyKey: string;
  ok: boolean;
  /** true when this key was already processed and the stored result is replayed */
  replayed: boolean;
  result?: R;
  error?: string;
}

export interface DeviceSession {
  device: Device;
  serverTime: ISODate;
  minAppVersion: string;
}
