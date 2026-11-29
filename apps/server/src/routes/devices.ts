import { Hono } from 'hono';
import {
  DEVICE_KINDS,
  WORKSTATION_PURPOSES,
  presenceOf,
  type DeviceConfigPatch,
  type DeviceSession,
} from '@ev/core';
import { type AppEnv, requireDevice, requirePermission } from '../auth.ts';
import { audit, recordChange } from '../changes.ts';
import { type DB, nowIso, tx } from '../db.ts';
import { getDevice, getSetting, rowToDevice } from '../repo.ts';
import { RateLimiter, newId, randomToken, sha256, sixDigitCode } from '../security.ts';

export const PAIRING_TTL_MS = 10 * 60_000;

const PATCH_COLUMNS: Record<keyof DeviceConfigPatch, string> = {
  name: 'name',
  kind: 'kind',
  purpose: 'purpose',
  branchId: 'branch_id',
  departmentId: 'department_id',
  roomId: 'room_id',
  kitchenStationId: 'kitchen_station_id',
  assignedEmployeeId: 'assigned_employee_id',
  printerId: 'printer_id',
  paymentTerminalId: 'payment_terminal_id',
  kioskMode: 'kiosk_mode',
};

function validatePatch(p: DeviceConfigPatch): string | null {
  if (p.name !== undefined && (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 80)) return 'name';
  if (p.purpose !== undefined && !WORKSTATION_PURPOSES.includes(p.purpose)) return 'purpose';
  if (p.kind !== undefined && !DEVICE_KINDS.includes(p.kind)) return 'kind';
  if (p.kioskMode !== undefined && typeof p.kioskMode !== 'boolean') return 'kioskMode';
  return null;
}

export function publicDevice(d: ReturnType<typeof rowToDevice>) {
  return { ...d, presence: presenceOf(d) };
}

function issuePairingCode(db: DB, deviceId: string, createdBy: string | null) {
  const token = randomToken(24);
  // Avoid colliding with another *live* 6-digit code.
  let code = sixDigitCode();
  for (let i = 0; i < 5; i++) {
    const clash = db.prepare('SELECT 1 FROM pairing_codes WHERE code = ? AND used_at IS NULL AND expires_at > ?').get(code, nowIso());
    if (!clash) break;
    code = sixDigitCode();
  }
  const expiresAt = new Date(Date.now() + PAIRING_TTL_MS).toISOString();
  // Only one live code per device.
  db.prepare('UPDATE pairing_codes SET used_at = ? WHERE device_id = ? AND used_at IS NULL').run(nowIso(), deviceId);
  db.prepare('INSERT INTO pairing_codes (token_hash, code, device_id, expires_at, created_by) VALUES (?, ?, ?, ?, ?)').run(
    sha256(token),
    code,
    deviceId,
    expiresAt,
    createdBy,
  );
  return { code, token, deviceId, expiresAt };
}

export function deviceSession(db: DB, deviceId: string): DeviceSession {
  return { device: getDevice(db, deviceId)!, serverTime: nowIso(), minAppVersion: getSetting(db, 'minAppVersion', '0.1.0') };
}

export function deviceRoutes() {
  const pairLimiter = new RateLimiter(10, 60_000);
  const r = new Hono<AppEnv>();

  // ----- Manager: central device management -----
  const mgr = new Hono<AppEnv>();
  mgr.use('*', requirePermission('devices.manage'));

  mgr.get('/', (c) => {
    const db = c.get('db');
    const branchId = c.req.query('branchId');
    const rows = (branchId
      ? db.prepare('SELECT * FROM devices WHERE branch_id = ? ORDER BY created_at').all(branchId)
      : db.prepare('SELECT * FROM devices ORDER BY created_at').all()) as Record<string, unknown>[];
    return c.json(rows.map((x) => publicDevice(rowToDevice(x))));
  });

  mgr.post('/', async (c) => {
    const db = c.get('db');
    const body = (await c.req.json().catch(() => ({}))) as DeviceConfigPatch;
    const bad = validatePatch(body);
    if (bad || !body.name || !body.purpose || !body.branchId) return c.json({ error: `validation:${bad ?? 'required'}` }, 400);
    const employee = c.get('employee')!;
    const id = newId('dev');
    const out = tx(db, () => {
      db.prepare(
        `INSERT INTO devices (id, name, kind, purpose, branch_id, department_id, room_id, kitchen_station_id, assigned_employee_id,
          printer_id, payment_terminal_id, kiosk_mode, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'pending', ?)`,
      ).run(
        id,
        body.name!.trim(),
        body.kind ?? 'desktop',
        body.purpose!,
        body.branchId!,
        body.departmentId ?? null,
        body.roomId ?? null,
        body.kitchenStationId ?? null,
        body.assignedEmployeeId ?? null,
        body.printerId ?? null,
        body.paymentTerminalId ?? null,
        body.kioskMode ? 1 : 0,
        nowIso(),
      );
      const d = getDevice(db, id)!;
      recordChange(db, 'device', id, 'upsert', publicDevice(d), d.branchId);
      audit(db, { employeeId: employee.id, deviceId: c.get('device')?.id, action: 'device.create', target: id });
      return { device: publicDevice(d), pairing: issuePairingCode(db, id, employee.id) };
    });
    return c.json(out, 201);
  });

  mgr.patch('/:id', async (c) => {
    const db = c.get('db');
    const id = c.req.param('id');
    const body = (await c.req.json().catch(() => ({}))) as DeviceConfigPatch;
    const bad = validatePatch(body);
    if (bad) return c.json({ error: `validation:${bad}` }, 400);
    const cur = getDevice(db, id);
    if (!cur) return c.json({ error: 'not_found' }, 404);
    if (cur.status === 'revoked') return c.json({ error: 'conflict:revoked' }, 409);
    const sets: string[] = [];
    const vals: (string | number | null)[] = [];
    for (const [k, col] of Object.entries(PATCH_COLUMNS) as [keyof DeviceConfigPatch, string][]) {
      if (k in body) {
        sets.push(`${col} = ?`);
        const v = body[k];
        vals.push(typeof v === 'boolean' ? (v ? 1 : 0) : ((v as string | null) ?? null));
      }
    }
    if (sets.length === 0) return c.json(publicDevice(cur));
    const d = tx(db, () => {
      db.prepare(`UPDATE devices SET ${sets.join(', ')} WHERE id = ?`).run(...vals, id);
      const d = getDevice(db, id)!;
      recordChange(db, 'device', id, 'upsert', publicDevice(d), d.branchId);
      audit(db, { employeeId: c.get('employee')!.id, action: 'device.update', target: id, details: body });
      return d;
    });
    return c.json(publicDevice(d));
  });

  /** New pairing code – also used to *replace* a broken device: the old token stops working on pair. */
  mgr.post('/:id/pairing-code', (c) => {
    const db = c.get('db');
    const id = c.req.param('id');
    const d = getDevice(db, id);
    if (!d) return c.json({ error: 'not_found' }, 404);
    if (d.status === 'revoked') return c.json({ error: 'conflict:revoked' }, 409);
    const p = tx(db, () => {
      audit(db, { employeeId: c.get('employee')!.id, action: 'device.pairing_code', target: id });
      return issuePairingCode(db, id, c.get('employee')!.id);
    });
    return c.json(p);
  });

  mgr.post('/:id/revoke', (c) => {
    const db = c.get('db');
    const id = c.req.param('id');
    const d = getDevice(db, id);
    if (!d) return c.json({ error: 'not_found' }, 404);
    const out = tx(db, () => {
      db.prepare("UPDATE devices SET status = 'revoked', revoked_at = ?, token_hash = NULL WHERE id = ?").run(nowIso(), id);
      db.prepare('UPDATE pairing_codes SET used_at = ? WHERE device_id = ? AND used_at IS NULL').run(nowIso(), id);
      db.prepare('DELETE FROM employee_sessions WHERE device_id = ?').run(id);
      const nd = getDevice(db, id)!;
      recordChange(db, 'device', id, 'upsert', publicDevice(nd), nd.branchId);
      audit(db, { employeeId: c.get('employee')!.id, action: 'device.revoke', target: id });
      return nd;
    });
    return c.json(publicDevice(out));
  });

  r.route('/devices', mgr);

  // ----- Public: pair a new device using QR token or 6-digit code -----
  r.post('/pair', async (c) => {
    const db = c.get('db');
    const ip = c.req.header('x-forwarded-for') ?? 'local';
    if (!pairLimiter.allow(ip)) return c.json({ error: 'rate_limited' }, 429);
    const body = (await c.req.json().catch(() => ({}))) as { code?: string; token?: string; appVersion?: string; userAgent?: string };
    const now = nowIso();
    const pc = (body.token
      ? db.prepare('SELECT * FROM pairing_codes WHERE token_hash = ?').get(sha256(body.token))
      : body.code && /^\d{6}$/.test(body.code)
        ? db.prepare('SELECT * FROM pairing_codes WHERE code = ? AND used_at IS NULL AND expires_at > ? ORDER BY expires_at DESC').get(body.code, now)
        : undefined) as { token_hash: string; device_id: string; expires_at: string; used_at: string | null } | undefined;
    if (!pc || pc.used_at || pc.expires_at <= now) return c.json({ error: 'invalid_or_expired_code' }, 400);
    const device = getDevice(db, pc.device_id);
    if (!device || device.status === 'revoked') return c.json({ error: 'invalid_or_expired_code' }, 400);

    const deviceToken = randomToken(32);
    tx(db, () => {
      db.prepare('UPDATE pairing_codes SET used_at = ? WHERE token_hash = ?').run(now, pc.token_hash);
      // Rotating the token logs out any previous physical device bound to this record (device replacement).
      db.prepare('DELETE FROM employee_sessions WHERE device_id = ?').run(device.id);
      db.prepare(
        "UPDATE devices SET status = 'active', token_hash = ?, last_seen_at = ?, app_version = ?, user_agent = ? WHERE id = ?",
      ).run(sha256(deviceToken), now, body.appVersion?.slice(0, 32) ?? null, (body.userAgent ?? c.req.header('user-agent') ?? '').slice(0, 300), device.id);
      const d = getDevice(db, device.id)!;
      recordChange(db, 'device', d.id, 'upsert', publicDevice(d), d.branchId);
      audit(db, { deviceId: d.id, action: 'device.paired', target: d.id });
    });
    return c.json({ deviceToken, session: deviceSession(db, device.id) });
  });

  // ----- Device self-service -----
  const self = new Hono<AppEnv>();
  self.use('*', requireDevice());
  self.get('/session', (c) => c.json(deviceSession(c.get('db'), c.get('device')!.id)));
  self.post('/heartbeat', async (c) => {
    const db = c.get('db');
    const body = (await c.req.json().catch(() => ({}))) as { appVersion?: string };
    const d = c.get('device')!;
    const wasOnline = presenceOf(d) === 'online';
    db.prepare('UPDATE devices SET last_seen_at = ?, app_version = COALESCE(?, app_version) WHERE id = ?').run(
      nowIso(),
      body.appVersion?.slice(0, 32) ?? null,
      d.id,
    );
    // Only broadcast presence transitions (offline→online), not every beat.
    if (!wasOnline) recordChange(db, 'device', d.id, 'upsert', publicDevice(getDevice(db, d.id)!), d.branchId);
    return c.json({ serverTime: nowIso(), minAppVersion: getSetting(db, 'minAppVersion', '0.1.0') });
  });
  r.route('/device', self);

  return r;
}
