import { describe, expect, it } from 'vitest';
import { registerMutation, MutationError } from './mutations.ts';
import { testServer } from './test-helpers.ts';

let counter = 0;
registerMutation<{ n: number }, { total: number }>('test.add', {
  permission: 'orders.create',
  handle: ({ db }, p) => {
    if (typeof p?.n !== 'number') throw new MutationError('validation:n');
    counter += p.n;
    db.prepare("INSERT INTO settings (key, value) VALUES ('t', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(counter));
    return { total: counter };
  },
});

describe('device pairing & management', () => {
  it('manager creates a device, device pairs by QR token and gets its workspace', async () => {
    const s = await testServer();
    const mgr = await s.login();
    const created = await s.call('POST', '/api/devices', { name: 'מטבח חם', purpose: 'kitchen', branchId: 'br_main', roomId: 'room_03' }, { 'x-employee-token': mgr });
    expect(created.status).toBe(201);
    expect(created.body.pairing.code).toMatch(/^\d{6}$/);
    expect(created.body.device.status).toBe('pending');

    const paired = await s.call('POST', '/api/pair', { token: created.body.pairing.token });
    expect(paired.status).toBe(200);
    expect(paired.body.session.device.purpose).toBe('kitchen');
    expect(paired.body.session.device.status).toBe('active');

    // single use
    const again = await s.call('POST', '/api/pair', { token: created.body.pairing.token });
    expect(again.status).toBe(400);

    const list = await s.call('GET', '/api/devices', undefined, { 'x-employee-token': mgr });
    expect(list.body[0].presence).toBe('online');
  });

  it('pairs with a 6-digit code', async () => {
    const s = await testServer();
    const mgr = await s.login();
    const c = await s.call('POST', '/api/devices', { name: 'קופה 1', purpose: 'pos', branchId: 'br_main' }, { 'x-employee-token': mgr });
    const p = await s.call('POST', '/api/pair', { code: c.body.pairing.code });
    expect(p.status).toBe(200);
  });

  it('non-managers cannot manage devices', async () => {
    const s = await testServer();
    const waiter = await s.login('emp_waiter', '2222');
    const r = await s.call('POST', '/api/devices', { name: 'x', purpose: 'pos', branchId: 'br_main' }, { 'x-employee-token': waiter });
    expect(r.status).toBe(403);
    const anon = await s.call('GET', '/api/devices');
    expect(anon.status).toBe(401);
  });

  it('revoking a device blocks it immediately', async () => {
    const s = await testServer();
    const { deviceId, deviceToken, managerToken } = await s.pairDevice('waiter');
    expect((await s.call('GET', '/api/device/session', undefined, { 'x-device-token': deviceToken })).status).toBe(200);
    const rv = await s.call('POST', `/api/devices/${deviceId}/revoke`, undefined, { 'x-employee-token': managerToken });
    expect(rv.body.status).toBe('revoked');
    const after = await s.call('GET', '/api/device/session', undefined, { 'x-device-token': deviceToken });
    expect(after.status).toBe(401); // token hash cleared
    const repatch = await s.call('PATCH', `/api/devices/${deviceId}`, { name: 'y' }, { 'x-employee-token': managerToken });
    expect(repatch.status).toBe(409);
  });

  it('replacing a device: re-pairing rotates the token and kicks the old device', async () => {
    const s = await testServer();
    const { deviceId, deviceToken, managerToken } = await s.pairDevice('pos');
    const pc = await s.call('POST', `/api/devices/${deviceId}/pairing-code`, undefined, { 'x-employee-token': managerToken });
    const np = await s.call('POST', '/api/pair', { token: pc.body.token });
    expect(np.status).toBe(200);
    expect((await s.call('GET', '/api/device/session', undefined, { 'x-device-token': deviceToken })).status).toBe(401);
    expect((await s.call('GET', '/api/device/session', undefined, { 'x-device-token': np.body.deviceToken })).status).toBe(200);
  });

  it('updates device configuration and records it in the change feed', async () => {
    const s = await testServer();
    const { deviceId, deviceToken, managerToken } = await s.pairDevice('pos');
    const up = await s.call('PATCH', `/api/devices/${deviceId}`, { purpose: 'bar', kioskMode: true, roomId: 'room_16' }, { 'x-employee-token': managerToken });
    expect(up.body).toMatchObject({ purpose: 'bar', kioskMode: true, roomId: 'room_16' });
    const bad = await s.call('PATCH', `/api/devices/${deviceId}`, { purpose: 'nope' }, { 'x-employee-token': managerToken });
    expect(bad.status).toBe(400);
    const sync = await s.call('GET', '/api/sync?since=0', undefined, { 'x-device-token': deviceToken });
    const last = sync.body.changes.filter((c: { entityId: string }) => c.entityId === deviceId).at(-1);
    expect(last.data.purpose).toBe('bar');
    const next = await s.call('GET', `/api/sync?since=${sync.body.cursor}`, undefined, { 'x-device-token': deviceToken });
    expect(next.body.changes).toEqual([]);
  });

  it('heartbeat updates last seen', async () => {
    const s = await testServer();
    const { deviceToken } = await s.pairDevice('pos');
    const hb = await s.call('POST', '/api/device/heartbeat', { appVersion: '0.1.1' }, { 'x-device-token': deviceToken });
    expect(hb.status).toBe(200);
    expect(hb.body.minAppVersion).toBe('0.1.0');
  });
});

describe('employee auth on top of device', () => {
  it('locks after repeated wrong PINs', async () => {
    const s = await testServer();
    for (let i = 0; i < 5; i++) await s.call('POST', '/api/auth/login', { employeeId: 'emp_waiter', pin: '0000' });
    const r = await s.call('POST', '/api/auth/login', { employeeId: 'emp_waiter', pin: '2222' });
    expect(r.status).toBe(423);
  });

  it('employee session opened on a device is bound to it', async () => {
    const s = await testServer();
    const a = await s.pairDevice('pos');
    const b = await s.pairDevice('pos');
    const tok = await s.login('emp_cashier', '1111', a.deviceToken);
    const onA = await s.call('GET', '/api/auth/me', undefined, { 'x-device-token': a.deviceToken, 'x-employee-token': tok });
    const onB = await s.call('GET', '/api/auth/me', undefined, { 'x-device-token': b.deviceToken, 'x-employee-token': tok });
    expect(onA.status).toBe(200);
    expect(onB.status).toBe(401);
  });
});

describe('idempotent mutations', () => {
  it('a retried key is applied once and replays the result', async () => {
    const s = await testServer();
    const { deviceToken } = await s.pairDevice('waiter');
    const emp = await s.login('emp_waiter', '2222', deviceToken);
    const h = { 'x-device-token': deviceToken, 'x-employee-token': emp };
    const env = { idempotencyKey: 'key-0000001', type: 'test.add', payload: { n: 5 }, createdAt: new Date().toISOString() };
    const r1 = await s.call('POST', '/api/mutations', { batch: [env] }, h);
    const r2 = await s.call('POST', '/api/mutations', { batch: [env, env] }, h);
    expect(r1.body.results[0]).toMatchObject({ ok: true, replayed: false });
    expect(r2.body.results.every((r: { replayed: boolean }) => r.replayed)).toBe(true);
    expect(r2.body.results[0].result).toEqual(r1.body.results[0].result);
  });

  it('enforces employee permission, not device purpose', async () => {
    const s = await testServer();
    const { deviceToken } = await s.pairDevice('waiter');
    const cleaner = await s.login('emp_cleaner', '5555', deviceToken);
    const r = await s.call(
      'POST',
      '/api/mutations',
      { batch: [{ idempotencyKey: 'key-0000002', type: 'test.add', payload: { n: 1 }, createdAt: new Date().toISOString() }] },
      { 'x-device-token': deviceToken, 'x-employee-token': cleaner },
    );
    expect(r.body.results[0].error).toBe('forbidden:orders.create');
  });

  it('accepts an offline action from an employee whose session has since ended on this device', async () => {
    const s = await testServer();
    const { deviceToken } = await s.pairDevice('waiter');
    const emp = await s.login('emp_waiter', '2222', deviceToken);
    const createdAt = new Date().toISOString();
    await s.call('POST', '/api/auth/logout', undefined, { 'x-employee-token': emp });
    const r = await s.call(
      'POST',
      '/api/mutations',
      { batch: [{ idempotencyKey: 'key-0000003', type: 'test.add', payload: { n: 1 }, createdAt, employeeId: 'emp_waiter' }] },
      { 'x-device-token': deviceToken },
    );
    expect(r.body.results[0].ok).toBe(true);
    // but cannot impersonate someone who never logged in on this device
    const r2 = await s.call(
      'POST',
      '/api/mutations',
      { batch: [{ idempotencyKey: 'key-0000004', type: 'test.add', payload: { n: 1 }, createdAt, employeeId: 'emp_owner' }] },
      { 'x-device-token': deviceToken },
    );
    expect(r2.body.results[0].ok).toBe(false);
  });

  it('validation errors are permanent and remembered', async () => {
    const s = await testServer();
    const { deviceToken } = await s.pairDevice('waiter');
    const emp = await s.login('emp_waiter', '2222', deviceToken);
    const h = { 'x-device-token': deviceToken, 'x-employee-token': emp };
    const env = { idempotencyKey: 'key-0000005', type: 'test.add', payload: {}, createdAt: new Date().toISOString() };
    const r = await s.call('POST', '/api/mutations', { batch: [env] }, h);
    expect(r.body.results[0].error).toBe('validation:n');
    const r2 = await s.call('POST', '/api/mutations', { batch: [env] }, h);
    expect(r2.body.results[0]).toMatchObject({ replayed: true, error: 'validation:n' });
  });
});
