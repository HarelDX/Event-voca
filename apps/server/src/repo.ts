import type { Device, Employee, Permission } from '@ev/core';
import { type DB, json } from './db.ts';

type Row = Record<string, unknown>;

export function rowToDevice(r: Row): Device {
  return {
    id: r.id as string,
    name: r.name as string,
    kind: r.kind as Device['kind'],
    purpose: r.purpose as Device['purpose'],
    branchId: r.branch_id as string,
    departmentId: (r.department_id as string) ?? null,
    roomId: (r.room_id as string) ?? null,
    kitchenStationId: (r.kitchen_station_id as string) ?? null,
    assignedEmployeeId: (r.assigned_employee_id as string) ?? null,
    printerId: (r.printer_id as string) ?? null,
    paymentTerminalId: (r.payment_terminal_id as string) ?? null,
    kioskMode: !!r.kiosk_mode,
    status: r.status as Device['status'],
    lastSeenAt: (r.last_seen_at as string) ?? null,
    appVersion: (r.app_version as string) ?? null,
    userAgent: (r.user_agent as string) ?? null,
    createdAt: r.created_at as string,
    revokedAt: (r.revoked_at as string) ?? null,
  };
}

export function getDevice(db: DB, id: string): Device | null {
  const r = db.prepare('SELECT * FROM devices WHERE id = ?').get(id) as Row | undefined;
  return r ? rowToDevice(r) : null;
}

export function rowToEmployee(r: Row): Employee {
  return {
    id: r.id as string,
    name: r.name as string,
    branchId: r.branch_id as string,
    roles: json<string[]>(r.roles as string, []),
    permissions: json<Permission[]>(r.permissions as string, []),
    active: !!r.active,
  };
}

export function getEmployee(db: DB, id: string): Employee | null {
  const r = db.prepare('SELECT * FROM employees WHERE id = ?').get(id) as Row | undefined;
  return r ? rowToEmployee(r) : null;
}

export function getSetting<T>(db: DB, key: string, fallback: T): T {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return r ? (JSON.parse(r.value) as T) : fallback;
}
export function setSetting(db: DB, key: string, value: unknown) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(
    key,
    JSON.stringify(value),
  );
}
