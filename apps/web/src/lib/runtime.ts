import {
  HEARTBEAT_INTERVAL_MS,
  Outbox,
  needsUpdate,
  type ChangeEvent,
  type DeviceSession,
  type Employee,
  type MutationEnvelope,
  type MutationResult,
} from '@ev/core';
import { api, onAuthError, tokens } from './api.ts';
import { idbOutboxStore, kv } from './idb.ts';

declare const __APP_VERSION__: string;
export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';

/**
 * Device runtime – one per tab. Owns: device session, employee session, heartbeat,
 * realtime socket, change-feed pull, and the outbox. Features subscribe to entity changes:
 *
 *   runtime.subscribe('kds_ticket', (change) => …)
 *   runtime.mutate('kitchen.bump', { ticketId })   // durable, idempotent, works offline
 */
export interface RuntimeState {
  session: DeviceSession | null;
  employee: Employee | null;
  online: boolean;
  realtime: boolean;
  pendingMutations: number;
  updateAvailable: boolean;
  revoked: boolean;
}

type ChangeListener = (c: ChangeEvent) => void;

class Runtime {
  state: RuntimeState = {
    session: null,
    employee: null,
    online: typeof navigator === 'undefined' ? true : navigator.onLine,
    realtime: false,
    pendingMutations: 0,
    updateAvailable: false,
    revoked: false,
  };
  private stateListeners = new Set<() => void>();
  private changeListeners = new Map<string, Set<ChangeListener>>();
  private cursor = 0;
  private ws: WebSocket | null = null;
  private timers: ReturnType<typeof setInterval>[] = [];
  private pulling: Promise<void> | null = null;
  private busyChecks = new Set<() => boolean>();
  private applyUpdate: (() => void) | null = null;
  private started = false;

  readonly outbox = new Outbox(idbOutboxStore, (batch) => this.send(batch), Date.now, () => void this.refreshPending());

  // ----- state -----
  private set(p: Partial<RuntimeState>) {
    this.state = { ...this.state, ...p };
    for (const l of this.stateListeners) l();
  }
  onState(l: () => void) {
    this.stateListeners.add(l);
    return () => this.stateListeners.delete(l);
  }

  // ----- lifecycle -----
  async start() {
    if (this.started) return;
    this.started = true;
    onAuthError((e) => {
      if (e.code === 'device_revoked' || (e.code === 'device_unauthorized' && tokens.device)) void this.wipe();
      if (e.code === 'employee_unauthorized' && this.state.employee) this.set({ employee: null });
    });
    window.addEventListener('online', () => {
      this.set({ online: true });
      void this.tick();
    });
    window.addEventListener('offline', () => this.set({ online: false }));
    this.cursor = (await kv.get<number>('meta', 'cursor')) ?? 0;
    if (tokens.device) {
      try {
        const session = await api<DeviceSession>('GET', '/device/session');
        await kv.set('meta', 'session', session);
        this.set({ session });
      } catch {
        // Offline start: continue with the cached session so the workstation still opens.
        const cached = await kv.get<DeviceSession>('meta', 'session');
        if (cached && tokens.device) this.set({ session: cached });
      }
      if (tokens.employee) {
        api<Employee>('GET', '/auth/me').then((employee) => this.set({ employee }), () => tokens.setEmployee(null));
      }
      this.connect();
    }
    this.timers.push(setInterval(() => void this.tick(), HEARTBEAT_INTERVAL_MS));
    this.timers.push(setInterval(() => void this.outbox.flush(), 5000));
    void this.refreshPending();
    void this.tick();
  }

  /** Called after successful pairing. */
  async paired(deviceToken: string, session: DeviceSession) {
    tokens.setDevice(deviceToken);
    tokens.setEmployee(null);
    this.cursor = 0;
    await kv.set('meta', 'cursor', 0);
    await kv.set('meta', 'session', session);
    this.set({ session, employee: null, revoked: false });
    this.connect();
    void this.tick();
  }

  /** Device revoked or replaced: forget everything local. */
  async wipe() {
    tokens.setDevice(null);
    tokens.setEmployee(null);
    this.ws?.close();
    this.ws = null;
    await kv.clearAll();
    this.cursor = 0;
    this.set({ session: null, employee: null, revoked: true, pendingMutations: 0 });
  }

  // ----- employee -----
  async login(employeeId: string, pin: string) {
    const r = await api<{ employeeToken: string; employee: Employee }>('POST', '/auth/login', { employeeId, pin });
    tokens.setEmployee(r.employeeToken);
    this.set({ employee: r.employee });
    void this.outbox.flush();
    return r.employee;
  }
  async logout() {
    try {
      await api('POST', '/auth/logout');
    } catch {
      /* offline: token just expires */
    }
    tokens.setEmployee(null);
    this.set({ employee: null });
  }

  // ----- heartbeat / sync -----
  private async tick() {
    if (!tokens.device) return;
    try {
      const hb = await api<{ minAppVersion: string }>('POST', '/device/heartbeat', { appVersion: APP_VERSION });
      this.set({ online: true });
      if (needsUpdate(APP_VERSION, hb.minAppVersion)) this.set({ updateAvailable: true });
      await this.pull();
      await this.outbox.flush();
    } catch (e) {
      if ((e as { status?: number }).status === undefined) this.set({ online: false });
    }
    this.maybeApplyUpdate();
  }

  pull(): Promise<void> {
    if (!this.pulling) this.pulling = this.doPull().finally(() => (this.pulling = null));
    return this.pulling;
  }
  private async doPull() {
    for (;;) {
      const r = await api<{ changes: ChangeEvent[]; cursor: number; more: boolean }>('GET', `/sync?since=${this.cursor}`);
      for (const c of r.changes) this.emit(c);
      this.cursor = r.cursor;
      await kv.set('meta', 'cursor', this.cursor);
      if (!r.more) break;
    }
  }

  private emit(c: ChangeEvent) {
    if (c.entity === 'device' && c.entityId === this.state.session?.device.id) {
      const device = c.data as DeviceSession['device'];
      if (device.status === 'revoked') return void this.wipe();
      const session = { ...this.state.session!, device };
      void kv.set('meta', 'session', session);
      this.set({ session });
    }
    for (const l of this.changeListeners.get(c.entity) ?? []) l(c);
    for (const l of this.changeListeners.get('*') ?? []) l(c);
  }

  subscribe(entity: string, l: ChangeListener) {
    const set = this.changeListeners.get(entity) ?? this.changeListeners.set(entity, new Set()).get(entity)!;
    set.add(l);
    return () => set.delete(l);
  }

  private connect() {
    if (!tokens.device || this.ws) return;
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/rt`);
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token: tokens.device }));
    ws.onmessage = (m) => {
      const msg = JSON.parse(String(m.data)) as { type: string };
      if (msg.type === 'ready') this.set({ realtime: true });
      if (msg.type === 'change') void this.pull().catch(() => {});
      if (msg.type === 'revoked') void this.wipe();
    };
    ws.onclose = (e) => {
      this.ws = null;
      this.set({ realtime: false });
      if (e.code === 4003) return void this.wipe();
      setTimeout(() => this.connect(), 3000 + Math.random() * 2000);
    };
  }

  // ----- mutations -----
  /** Durable, idempotent action. Resolves with the idempotency key once queued (not once applied). */
  async mutate<T>(type: string, payload: T, key?: string): Promise<string> {
    const k = await this.outbox.enqueue(type, payload, { key, employeeId: this.state.employee?.id ?? null });
    void this.outbox.flush();
    return k;
  }

  private async send(batch: MutationEnvelope[]): Promise<MutationResult[]> {
    const r = await api<{ results: MutationResult[] }>('POST', '/mutations', { batch });
    void this.pull().catch(() => {});
    return r.results;
  }

  private async refreshPending() {
    this.set({ pendingMutations: (await this.outbox.pending()).length });
  }

  // ----- updates -----
  /** Workspaces register "busy" checks (open order, payment in progress) to defer updates. */
  registerBusyCheck(fn: () => boolean) {
    this.busyChecks.add(fn);
    return () => this.busyChecks.delete(fn);
  }
  setUpdateHandler(fn: () => void) {
    this.applyUpdate = fn;
    this.set({ updateAvailable: true });
  }
  private maybeApplyUpdate() {
    if (!this.state.updateAvailable || !this.applyUpdate) return;
    if (this.state.pendingMutations > 0) return;
    for (const b of this.busyChecks) if (b()) return;
    this.applyUpdate();
  }
}

export const runtime = new Runtime();
