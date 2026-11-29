import type { Context, MiddlewareHandler } from 'hono';
import type { Device, Employee, Permission } from '@ev/core';
import { type DB, nowIso } from './db.ts';
import { getDevice, getEmployee, rowToDevice } from './repo.ts';
import { sha256 } from './security.ts';

export type AppEnv = {
  Variables: {
    db: DB;
    device: Device | null;
    employee: Employee | null;
  };
};

export const DEVICE_HEADER = 'x-device-token';
export const EMPLOYEE_HEADER = 'x-employee-token';

/** Resolve device + employee from headers (never throws; guards below enforce). */
export function identify(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const db = c.get('db');
    const dt = c.req.header(DEVICE_HEADER);
    let device: Device | null = null;
    if (dt) {
      const r = db.prepare('SELECT * FROM devices WHERE token_hash = ?').get(sha256(dt)) as Record<string, unknown> | undefined;
      if (r) device = rowToDevice(r);
    }
    c.set('device', device);

    const et = c.req.header(EMPLOYEE_HEADER);
    let employee: Employee | null = null;
    if (et) {
      const s = db.prepare('SELECT employee_id, device_id, expires_at FROM employee_sessions WHERE token_hash = ?').get(sha256(et)) as
        | { employee_id: string; device_id: string | null; expires_at: string }
        | undefined;
      // An employee session opened on a device is bound to that device.
      if (s && s.expires_at > nowIso() && (s.device_id === null || s.device_id === device?.id)) {
        const e = getEmployee(db, s.employee_id);
        if (e?.active) employee = e;
      }
    }
    c.set('employee', employee);
    await next();
  };
}

export function requireDevice(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const d = c.get('device');
    if (!d) return c.json({ error: 'device_unauthorized' }, 401);
    if (d.status === 'revoked') return c.json({ error: 'device_revoked' }, 403);
    if (d.status !== 'active') return c.json({ error: 'device_not_active' }, 403);
    await next();
  };
}

export function requirePermission(p: Permission): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const e = c.get('employee');
    if (!e) return c.json({ error: 'employee_unauthorized' }, 401);
    if (!e.permissions.includes(p)) return c.json({ error: 'forbidden' }, 403);
    await next();
  };
}

export const ctxDb = (c: Context<AppEnv>) => c.get('db');
export { getDevice };
