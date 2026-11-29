import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { seed } from './seed.ts';

/** Spin up an in-memory server with seed data and small request helpers. Shared by all feature tests. */
export async function testServer() {
  const db = openDb(':memory:');
  seed(db, { ownerPin: '1234' });
  const app = createApp(db);

  async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await app.request(path, {
      method,
      headers: { 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  async function login(employeeId = 'emp_owner', pin = '1234', deviceToken?: string) {
    const r = await call('POST', '/api/auth/login', { employeeId, pin }, deviceToken ? { 'x-device-token': deviceToken } : {});
    if (r.status !== 200) throw new Error(`login failed ${r.status} ${JSON.stringify(r.body)}`);
    return r.body.employeeToken as string;
  }

  /** Create + pair a device; returns its token and id. */
  async function pairDevice(purpose = 'pos', extra: Record<string, unknown> = {}) {
    const mgr = await login();
    const created = await call(
      'POST',
      '/api/devices',
      { name: `test ${purpose}`, purpose, branchId: 'br_main', ...extra },
      { 'x-employee-token': mgr },
    );
    if (created.status !== 201) throw new Error(JSON.stringify(created.body));
    const paired = await call('POST', '/api/pair', { token: created.body.pairing.token, appVersion: '0.1.0' });
    return { deviceId: created.body.device.id as string, deviceToken: paired.body.deviceToken as string, managerToken: mgr };
  }

  return { db, app, call, login, pairDevice };
}
