import type { Device, Employee, MutationEnvelope, MutationResult, Permission } from '@ev/core';
import { type DB, nowIso, tx } from './db.ts';

/**
 * Mutation registry. Features register handlers for their action types:
 *
 *   registerMutation('kitchen.bump', { permission: 'kitchen.bump', handle: (ctx, payload) => ... })
 *
 * The pipeline guarantees exactly-once effects per idempotency key: the handler runs inside a
 * transaction together with the idempotency record, so a crash can't leave a half-applied action,
 * and a retried key replays the stored result instead of running again.
 */
export class MutationError extends Error {
  /** code prefix decides retry policy on the client: validation|forbidden|conflict|not_found are permanent */
  constructor(public code: string, message?: string) {
    super(message ?? code);
  }
}

export interface MutationCtx {
  db: DB;
  device: Device;
  employee: Employee | null;
  key: string;
}

export interface MutationHandler<P = any, R = unknown> {
  permission: Permission | null;
  /** Mutations that need an identified employee (most do). */
  requireEmployee?: boolean;
  handle: (ctx: MutationCtx, payload: P) => R;
}

const registry = new Map<string, MutationHandler>();

export function registerMutation<P, R>(type: string, h: MutationHandler<P, R>): void {
  if (registry.has(type)) throw new Error(`mutation ${type} already registered`);
  registry.set(type, h as MutationHandler);
}

export function processMutation(db: DB, device: Device, employee: Employee | null, env: MutationEnvelope): MutationResult {
  const key = env.idempotencyKey;
  if (typeof key !== 'string' || key.length < 8 || key.length > 128) {
    return { idempotencyKey: String(key), ok: false, replayed: false, error: 'validation:bad_key' };
  }
  const prev = db.prepare('SELECT ok, result, device_id FROM idempotency WHERE key = ?').get(key) as
    | { ok: number; result: string | null; device_id: string | null }
    | undefined;
  if (prev) {
    const stored = prev.result ? JSON.parse(prev.result) : undefined;
    return prev.ok
      ? { idempotencyKey: key, ok: true, replayed: true, result: stored }
      : { idempotencyKey: key, ok: false, replayed: true, error: stored as string };
  }

  const h = registry.get(env.type);
  if (!h) return { idempotencyKey: key, ok: false, replayed: false, error: `validation:unknown_type:${env.type}` };
  if ((h.requireEmployee ?? true) && !employee) return { idempotencyKey: key, ok: false, replayed: false, error: 'forbidden:employee_required' };
  if (h.permission && !employee?.permissions.includes(h.permission))
    return { idempotencyKey: key, ok: false, replayed: false, error: `forbidden:${h.permission}` };

  try {
    const result = tx(db, () => {
      const r = h.handle({ db, device, employee, key }, env.payload);
      db.prepare('INSERT INTO idempotency (key, type, device_id, result, ok, created_at) VALUES (?, ?, ?, ?, 1, ?)').run(
        key,
        env.type,
        device.id,
        r === undefined ? null : JSON.stringify(r),
        nowIso(),
      );
      return r;
    });
    return { idempotencyKey: key, ok: true, replayed: false, result };
  } catch (e) {
    const code = e instanceof MutationError ? e.code : 'internal';
    // Permanent failures are remembered so a retry gets the same answer; transient ones are not.
    if (e instanceof MutationError && /^(validation|forbidden|conflict|not_found)/.test(code)) {
      db.prepare('INSERT OR IGNORE INTO idempotency (key, type, device_id, result, ok, created_at) VALUES (?, ?, ?, ?, 0, ?)').run(
        key,
        env.type,
        device.id,
        JSON.stringify(code),
        nowIso(),
      );
    } else if (!(e instanceof MutationError)) {
      console.error('mutation failed', env.type, e);
    }
    return { idempotencyKey: key, ok: false, replayed: false, error: code };
  }
}

/** For tests. */
export function _resetMutations() {
  registry.clear();
}
