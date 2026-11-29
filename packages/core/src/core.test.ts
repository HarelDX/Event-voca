import { describe, expect, it } from 'vitest';
import { MemoryOutboxStore, Outbox, backoffMs } from './outbox.ts';
import { compareVersions, needsUpdate, presenceOf } from './presence.ts';
import { canOperate, guardNavigation, resolveStartPath } from './workstation.ts';
import type { MutationEnvelope, MutationResult } from './types.ts';

describe('workstation', () => {
  it('opens the right workspace per purpose', () => {
    expect(resolveStartPath({ purpose: 'kitchen', status: 'active' })).toBe('/ws/kitchen');
    expect(resolveStartPath({ purpose: 'hostess', status: 'active' })).toBe('/ws/hostess');
    expect(resolveStartPath({ purpose: 'pos', status: 'revoked' })).toBe('/pair');
    expect(resolveStartPath(null)).toBe('/pair');
  });
  it('kiosk mode keeps the device inside its workspace', () => {
    const d = { purpose: 'pos' as const, status: 'active' as const, kioskMode: true };
    expect(guardNavigation(d, '/manage')).toBe('/ws/pos');
    expect(guardNavigation(d, '/ws/pos/sale/1')).toBe('/ws/pos/sale/1');
    expect(guardNavigation(d, '/lock')).toBe('/lock');
    expect(guardNavigation({ ...d, kioskMode: false }, '/manage')).toBe('/manage');
    expect(guardNavigation(null, '/ws/pos')).toBe('/pair');
    expect(guardNavigation(null, '/manage/devices')).toBe('/manage/devices');
  });
  it('workstation never grants permissions', () => {
    expect(canOperate('pos', ['orders.create'])).toBe(false);
    expect(canOperate('pos', ['pos.sell'])).toBe(true);
    expect(canOperate('customer_display', [])).toBe(true);
  });
});

describe('presence & versions', () => {
  it('computes online/offline', () => {
    const now = Date.parse('2026-01-01T00:02:00Z');
    expect(presenceOf({ status: 'active', lastSeenAt: '2026-01-01T00:01:30Z' }, now)).toBe('online');
    expect(presenceOf({ status: 'active', lastSeenAt: '2026-01-01T00:00:00Z' }, now)).toBe('offline');
    expect(presenceOf({ status: 'revoked', lastSeenAt: '2026-01-01T00:01:59Z' }, now)).toBe('revoked');
    expect(presenceOf({ status: 'pending', lastSeenAt: null }, now)).toBe('never');
  });
  it('compares versions', () => {
    expect(compareVersions('1.10.0', '1.9.9')).toBeGreaterThan(0);
    expect(needsUpdate('0.1.0', '0.2.0')).toBe(true);
    expect(needsUpdate('0.2.0', '0.2.0')).toBe(false);
  });
});

describe('outbox', () => {
  function serverSim() {
    const seen = new Map<string, unknown>();
    let applied = 0;
    let online = true;
    const transport = async (batch: MutationEnvelope[]): Promise<MutationResult[]> => {
      if (!online) throw new Error('offline');
      return batch.map((e) => {
        if (seen.has(e.idempotencyKey)) return { idempotencyKey: e.idempotencyKey, ok: true, replayed: true, result: seen.get(e.idempotencyKey) };
        if (e.type === 'bad') return { idempotencyKey: e.idempotencyKey, ok: false, replayed: false, error: 'validation:x' };
        applied++;
        seen.set(e.idempotencyKey, applied);
        return { idempotencyKey: e.idempotencyKey, ok: true, replayed: false, result: applied };
      });
    };
    return { transport, setOnline: (v: boolean) => (online = v), applied: () => applied };
  }

  it('survives disconnects without duplicates', async () => {
    let t = 0;
    const s = serverSim();
    const ob = new Outbox(new MemoryOutboxStore(), s.transport, () => t);
    s.setOnline(false);
    const k = await ob.enqueue('order.create', { a: 1 });
    await ob.enqueue('order.create', { a: 1 }, { key: k }); // double tap
    await ob.flush();
    expect((await ob.pending()).length).toBe(1);
    s.setOnline(true);
    await ob.flush(); // still backing off
    expect(s.applied()).toBe(0);
    t += backoffMs(1);
    await ob.flush();
    expect(s.applied()).toBe(1);
    expect((await ob.pending()).length).toBe(0);
  });

  it('marks permanent errors failed instead of retrying forever', async () => {
    const s = serverSim();
    const store = new MemoryOutboxStore();
    const ob = new Outbox(store, s.transport, () => 0);
    const k = await ob.enqueue('bad', {});
    await ob.flush();
    expect((await store.get(k))?.state).toBe('failed');
  });

  it('only one flush runs at a time', async () => {
    const s = serverSim();
    const ob = new Outbox(new MemoryOutboxStore(), s.transport, () => 0);
    await ob.enqueue('x', 1);
    await Promise.all([ob.flush(), ob.flush(), ob.flush()]);
    expect(s.applied()).toBe(1);
  });
});
