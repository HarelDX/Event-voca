import type { Hono } from 'hono';
import type { AppEnv } from './auth.ts';
import type { DB } from './db.ts';

/**
 * Feature registration point. Each feature lives in src/features/<name>/ and exports
 * `register(app, db)` which may:
 *  - run its own migrations: `migrate(db, [{ id: '<feature>_0001', sql }])` (never edit an applied one)
 *  - mount routes: `app.route('/api/<feature>', routes)`
 * Mutation handlers are registered at module top level with `registerMutation('<feature>.<action>', …)`
 * so they register exactly once per process.
 *
 * Add one import + one entry per feature below.
 */
export type FeatureRegister = (app: Hono<AppEnv>, db: DB) => void;
const features: FeatureRegister[] = [];

export function registerFeatures(app: Hono<AppEnv>, db: DB) {
  for (const f of features) f(app, db);
}
