import type { ChangeEvent } from '@ev/core';
import { type DB, nowIso, json } from './db.ts';

type Listener = (e: ChangeEvent & { branchId: string | null }) => void;
const listeners = new Set<Listener>();

export function onChange(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Append to the change feed. Call inside the same transaction as the write it describes. */
export function recordChange(
  db: DB,
  entity: string,
  entityId: string,
  op: 'upsert' | 'delete',
  data: unknown,
  branchId: string | null,
): number {
  const at = nowIso();
  const r = db
    .prepare('INSERT INTO change_log (entity, entity_id, op, data, branch_id, at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(entity, entityId, op, data === undefined ? null : JSON.stringify(data), branchId, at);
  const seq = Number(r.lastInsertRowid);
  // Notify after the current tick so listeners see committed data.
  queueMicrotask(() => {
    for (const l of listeners) l({ seq, entity, entityId, op, data, at, branchId });
  });
  return seq;
}

export function changesSince(db: DB, since: number, branchId: string, limit = 500): ChangeEvent[] {
  const rows = db
    .prepare(
      'SELECT seq, entity, entity_id, op, data, at FROM change_log WHERE seq > ? AND (branch_id IS NULL OR branch_id = ?) ORDER BY seq LIMIT ?',
    )
    .all(since, branchId, limit) as { seq: number; entity: string; entity_id: string; op: 'upsert' | 'delete'; data: string | null; at: string }[];
  return rows.map((r) => ({ seq: r.seq, entity: r.entity, entityId: r.entity_id, op: r.op, data: json(r.data, null), at: r.at }));
}

export function audit(
  db: DB,
  a: { employeeId?: string | null; deviceId?: string | null; action: string; target?: string; details?: unknown },
) {
  db.prepare('INSERT INTO audit_log (at, actor_employee_id, actor_device_id, action, target, details) VALUES (?, ?, ?, ?, ?, ?)').run(
    nowIso(),
    a.employeeId ?? null,
    a.deviceId ?? null,
    a.action,
    a.target ?? null,
    a.details === undefined ? null : JSON.stringify(a.details),
  );
}
