import type { MutationEnvelope, MutationResult } from './types.ts';

/**
 * Durable outbox. Every business action is written here first (with a client-generated
 * idempotency key) and retried until the server acknowledges it. The server dedupes by key,
 * so retries after disconnects never create duplicate orders / payments / check-ins.
 *
 * Storage is pluggable: IndexedDB in the browser, in-memory in tests.
 */
export interface OutboxItem {
  envelope: MutationEnvelope;
  attempts: number;
  nextAttemptAt: number; // epoch ms
  lastError: string | null;
  state: 'pending' | 'inflight' | 'done' | 'failed';
  result?: unknown;
}

export interface OutboxStore {
  put(item: OutboxItem): Promise<void>;
  get(key: string): Promise<OutboxItem | undefined>;
  list(): Promise<OutboxItem[]>;
  delete(key: string): Promise<void>;
}

export type Transport = (batch: MutationEnvelope[]) => Promise<MutationResult[]>;

export class MemoryOutboxStore implements OutboxStore {
  private m = new Map<string, OutboxItem>();
  async put(i: OutboxItem) { this.m.set(i.envelope.idempotencyKey, structuredClone(i)); }
  async get(k: string) { const v = this.m.get(k); return v && structuredClone(v); }
  async list() { return [...this.m.values()].map((v) => structuredClone(v)); }
  async delete(k: string) { this.m.delete(k); }
}

export function newIdempotencyKey(): string {
  return globalThis.crypto.randomUUID();
}

/** Exponential backoff with cap: 1s, 2s, 4s … 60s */
export function backoffMs(attempts: number): number {
  return Math.min(60_000, 1000 * 2 ** Math.max(0, attempts - 1));
}

/** Errors that will never succeed on retry (validation / permission). */
export const PERMANENT_ERRORS = new Set(['validation', 'forbidden', 'conflict', 'not_found']);

export class Outbox {
  private flushing: Promise<void> | null = null;
  constructor(
    private store: OutboxStore,
    private transport: Transport,
    private now: () => number = Date.now,
    private onChange?: () => void,
  ) {}

  async enqueue<T>(type: string, payload: T, opts: { key?: string; employeeId?: string | null } = {}): Promise<string> {
    const key = opts.key ?? newIdempotencyKey();
    const existing = await this.store.get(key);
    if (existing) return key; // enqueue itself is idempotent (double-tap)
    await this.store.put({
      envelope: { idempotencyKey: key, type, payload, createdAt: new Date(this.now()).toISOString(), employeeId: opts.employeeId ?? null },
      attempts: 0,
      nextAttemptAt: 0,
      lastError: null,
      state: 'pending',
    });
    this.onChange?.();
    return key;
  }

  async pending(): Promise<OutboxItem[]> {
    return (await this.store.list()).filter((i) => i.state === 'pending' || i.state === 'inflight');
  }

  /** Send all due items. Safe to call concurrently – only one flush runs at a time. */
  flush(): Promise<void> {
    if (!this.flushing) this.flushing = this.doFlush().finally(() => (this.flushing = null));
    return this.flushing;
  }

  private async doFlush(): Promise<void> {
    const now = this.now();
    const due = (await this.store.list())
      .filter((i) => (i.state === 'pending' || i.state === 'inflight') && i.nextAttemptAt <= now)
      .sort((a, b) => a.envelope.createdAt.localeCompare(b.envelope.createdAt));
    if (due.length === 0) return;
    for (const i of due) await this.store.put({ ...i, state: 'inflight' });
    let results: MutationResult[];
    try {
      results = await this.transport(due.map((d) => d.envelope));
    } catch (e) {
      for (const i of due) await this.retryLater(i, String((e as Error)?.message ?? e));
      this.onChange?.();
      return;
    }
    const byKey = new Map(results.map((r) => [r.idempotencyKey, r]));
    for (const i of due) {
      const r = byKey.get(i.envelope.idempotencyKey);
      if (!r) await this.retryLater(i, 'no_result');
      else if (r.ok) await this.store.put({ ...i, state: 'done', result: r.result, lastError: null, attempts: i.attempts + 1 });
      else if (r.error && PERMANENT_ERRORS.has(r.error.split(':')[0]!))
        await this.store.put({ ...i, state: 'failed', lastError: r.error, attempts: i.attempts + 1 });
      else await this.retryLater(i, r.error ?? 'error');
    }
    this.onChange?.();
  }

  private async retryLater(i: OutboxItem, err: string) {
    const attempts = i.attempts + 1;
    await this.store.put({ ...i, state: 'pending', attempts, lastError: err, nextAttemptAt: this.now() + backoffMs(attempts) });
  }

  /** Remove acknowledged items older than `maxAgeMs`. */
  async prune(maxAgeMs = 24 * 3600_000): Promise<void> {
    const cutoff = this.now() - maxAgeMs;
    for (const i of await this.store.list()) {
      if (i.state === 'done' && Date.parse(i.envelope.createdAt) < cutoff) await this.store.delete(i.envelope.idempotencyKey);
    }
  }
}
