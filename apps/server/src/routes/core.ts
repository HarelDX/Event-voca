import { Hono } from 'hono';
import type { Employee, MutationEnvelope } from '@ev/core';
import { type AppEnv, requireDevice } from '../auth.ts';
import { audit, changesSince } from '../changes.ts';
import { type DB, nowIso } from '../db.ts';
import { processMutation } from '../mutations.ts';
import { getEmployee } from '../repo.ts';
import { RateLimiter, randomToken, sha256, verifyPin } from '../security.ts';

const SESSION_TTL_MS = 12 * 3600_000;
const MAX_FAILED = 5;
const LOCK_MS = 5 * 60_000;

/**
 * An envelope names the employee who acted (possibly offline, possibly before their session ended).
 * We accept it only if that employee held a session on *this* device covering the action time,
 * so a device can never act as an employee who wasn't authenticated on it.
 */
function resolveActor(db: DB, deviceId: string, current: Employee | null, env: MutationEnvelope): Employee | null {
  if (!env.employeeId || env.employeeId === current?.id) return current;
  const at = typeof env.createdAt === 'string' ? env.createdAt : '';
  const s = db
    .prepare('SELECT 1 FROM employee_sessions WHERE employee_id = ? AND device_id = ? AND created_at <= ? AND expires_at >= ? LIMIT 1')
    .get(env.employeeId, deviceId, at, at);
  if (!s) return null;
  const e = getEmployee(db, env.employeeId);
  return e?.active ? e : null;
}

export function coreRoutes() {
  const loginLimiter = new RateLimiter(30, 60_000);
  const r = new Hono<AppEnv>();

  // ----- Organization (branches / departments / rooms) -----
  r.get('/org', (c) => {
    if (!c.get('device') && !c.get('employee')) return c.json({ error: 'unauthorized' }, 401);
    const db = c.get('db');
    return c.json({
      branches: db.prepare('SELECT id, name FROM branches ORDER BY name').all(),
      departments: db.prepare('SELECT id, branch_id AS branchId, name FROM departments ORDER BY name').all(),
      rooms: db.prepare('SELECT id, branch_id AS branchId, name FROM rooms ORDER BY rowid').all(),
    });
  });

  /**
   * Read-only peripheral lists for dropdowns (device config etc.). Printing / payments features own
   * the full CRUD under /api/printers and /api/payment-terminals.
   */
  r.get('/peripherals', (c) => {
    if (!c.get('device') && !c.get('employee')) return c.json({ error: 'unauthorized' }, 401);
    const db = c.get('db');
    return c.json({
      printers: db.prepare('SELECT id, name, branch_id AS branchId, role, connection, status FROM printers ORDER BY name').all(),
      paymentTerminals: db
        .prepare('SELECT id, name, branch_id AS branchId, provider, integration, status FROM payment_terminals ORDER BY name')
        .all(),
      employees: c.get('employee')?.permissions.includes('devices.manage')
        ? db.prepare('SELECT id, name, branch_id AS branchId FROM employees WHERE active = 1 ORDER BY name').all()
        : [],
    });
  });

  // ----- Employee auth (on top of device identity) -----
  /** Names for the PIN-pad picker on a paired device (no PINs, no permissions). */
  r.get('/auth/employees', requireDevice(), (c) => {
    const d = c.get('device')!;
    return c.json(c.get('db').prepare('SELECT id, name FROM employees WHERE active = 1 AND branch_id = ? ORDER BY name').all(d.branchId));
  });

  r.post('/auth/login', async (c) => {
    const db = c.get('db');
    const ip = c.req.header('x-forwarded-for') ?? 'local';
    if (!loginLimiter.allow(ip)) return c.json({ error: 'rate_limited' }, 429);
    const { employeeId, pin } = (await c.req.json().catch(() => ({}))) as { employeeId?: string; pin?: string };
    if (!employeeId || !pin) return c.json({ error: 'validation' }, 400);
    const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(employeeId) as
      | { id: string; pin_hash: string; active: number; failed_attempts: number; locked_until: string | null; branch_id: string }
      | undefined;
    const now = nowIso();
    if (!row || !row.active) return c.json({ error: 'invalid_credentials' }, 401);
    if (row.locked_until && row.locked_until > now) return c.json({ error: 'locked', until: row.locked_until }, 423);
    const device = c.get('device');
    if (device && device.status !== 'active') return c.json({ error: 'device_revoked' }, 403);
    if (!verifyPin(pin, row.pin_hash)) {
      const n = row.failed_attempts + 1;
      db.prepare('UPDATE employees SET failed_attempts = ?, locked_until = ? WHERE id = ?').run(
        n >= MAX_FAILED ? 0 : n,
        n >= MAX_FAILED ? new Date(Date.now() + LOCK_MS).toISOString() : null,
        row.id,
      );
      audit(db, { employeeId: row.id, deviceId: device?.id, action: 'auth.failed' });
      return c.json({ error: 'invalid_credentials' }, 401);
    }
    db.prepare('UPDATE employees SET failed_attempts = 0, locked_until = NULL WHERE id = ?').run(row.id);
    const token = randomToken(32);
    db.prepare('INSERT INTO employee_sessions (token_hash, employee_id, device_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)').run(
      sha256(token),
      row.id,
      device?.id ?? null,
      new Date(Date.now() + SESSION_TTL_MS).toISOString(),
      now,
    );
    audit(db, { employeeId: row.id, deviceId: device?.id, action: 'auth.login' });
    return c.json({ employeeToken: token, employee: getEmployee(db, row.id) });
  });

  r.post('/auth/logout', (c) => {
    const t = c.req.header('x-employee-token');
    // Expire rather than delete: offline actions created during the session stay attributable.
    if (t) c.get('db').prepare('UPDATE employee_sessions SET expires_at = ? WHERE token_hash = ?').run(nowIso(), sha256(t));
    return c.json({ ok: true });
  });

  r.get('/auth/me', (c) => {
    const e = c.get('employee');
    return e ? c.json(e) : c.json({ error: 'employee_unauthorized' }, 401);
  });

  // ----- Sync -----
  r.get('/sync', requireDevice(), (c) => {
    const since = Number(c.req.query('since') ?? 0) || 0;
    const d = c.get('device')!;
    const changes = changesSince(c.get('db'), since, d.branchId);
    const last = changes.at(-1);
    return c.json({ changes, cursor: last ? last.seq : since, more: changes.length === 500 });
  });

  r.post('/mutations', requireDevice(), async (c) => {
    const body = (await c.req.json().catch(() => null)) as { batch?: MutationEnvelope[] } | null;
    if (!body || !Array.isArray(body.batch) || body.batch.length > 100) return c.json({ error: 'validation' }, 400);
    const db = c.get('db');
    const device = c.get('device')!;
    const employee = c.get('employee');
    const results = body.batch.map((env) => {
      return processMutation(db, device, resolveActor(db, device.id, employee, env), env);
    });
    return c.json({ results });
  });

  return r;
}
