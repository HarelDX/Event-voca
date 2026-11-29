import { DatabaseSync } from 'node:sqlite';

export type DB = DatabaseSync;

/**
 * Schema migrations. Each feature appends its own migration with a new id
 * (never edit an applied migration). Production swaps SQLite for Postgres behind the same queries.
 */
export const MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: '0001_foundation',
    sql: `
CREATE TABLE branches (id TEXT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE departments (id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), name TEXT NOT NULL);
CREATE TABLE rooms (id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), name TEXT NOT NULL);

CREATE TABLE employees (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, branch_id TEXT NOT NULL,
  roles TEXT NOT NULL DEFAULT '[]', permissions TEXT NOT NULL DEFAULT '[]',
  pin_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
  failed_attempts INTEGER NOT NULL DEFAULT 0, locked_until TEXT
);
CREATE TABLE employee_sessions (
  token_hash TEXT PRIMARY KEY, employee_id TEXT NOT NULL REFERENCES employees(id),
  device_id TEXT, expires_at TEXT NOT NULL, created_at TEXT NOT NULL
);

CREATE TABLE devices (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, purpose TEXT NOT NULL,
  branch_id TEXT NOT NULL REFERENCES branches(id), department_id TEXT, room_id TEXT,
  kitchen_station_id TEXT, assigned_employee_id TEXT, printer_id TEXT, payment_terminal_id TEXT,
  kiosk_mode INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending',
  token_hash TEXT UNIQUE, last_seen_at TEXT, app_version TEXT, user_agent TEXT,
  created_at TEXT NOT NULL, revoked_at TEXT
);
CREATE TABLE pairing_codes (
  token_hash TEXT PRIMARY KEY, code TEXT NOT NULL, device_id TEXT NOT NULL REFERENCES devices(id),
  expires_at TEXT NOT NULL, used_at TEXT, created_by TEXT
);
CREATE INDEX pairing_codes_code ON pairing_codes(code);

CREATE TABLE printers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, branch_id TEXT NOT NULL, role TEXT NOT NULL,
  connection TEXT NOT NULL, address TEXT, bridge_device_id TEXT, paper_width_mm INTEGER NOT NULL DEFAULT 80,
  fallback_printer_id TEXT, has_cash_drawer INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unknown', last_error TEXT
);
CREATE TABLE payment_terminals (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, branch_id TEXT NOT NULL, provider TEXT NOT NULL,
  integration TEXT NOT NULL, external_id TEXT, bridge_device_id TEXT, status TEXT NOT NULL DEFAULT 'unknown'
);

CREATE TABLE change_log (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, entity TEXT NOT NULL, entity_id TEXT NOT NULL,
  op TEXT NOT NULL, data TEXT, branch_id TEXT, at TEXT NOT NULL
);
CREATE TABLE idempotency (
  key TEXT PRIMARY KEY, type TEXT NOT NULL, device_id TEXT, result TEXT, ok INTEGER NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, actor_employee_id TEXT, actor_device_id TEXT,
  action TEXT NOT NULL, target TEXT, details TEXT
);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`,
  },
];

export function openDb(path = ':memory:'): DB {
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  migrate(db);
  return db;
}

export function migrate(db: DB, extra: { id: string; sql: string }[] = []): void {
  db.exec('CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, at TEXT NOT NULL)');
  const done = new Set((db.prepare('SELECT id FROM _migrations').all() as { id: string }[]).map((r) => r.id));
  for (const m of [...MIGRATIONS, ...extra]) {
    if (done.has(m.id)) continue;
    tx(db, () => {
      db.exec(m.sql);
      db.prepare('INSERT INTO _migrations (id, at) VALUES (?, ?)').run(m.id, new Date().toISOString());
    });
  }
}

/** Run fn in a transaction (nested calls join the outer transaction). */
export function tx<T>(db: DB, fn: () => T): T {
  if (db.isTransaction) return fn();
  db.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    if (db.isTransaction) db.exec('ROLLBACK');
    throw e;
  }
}

export const nowIso = () => new Date().toISOString();
export const json = <T>(s: string | null | undefined, fallback: T): T => (s ? (JSON.parse(s) as T) : fallback);
