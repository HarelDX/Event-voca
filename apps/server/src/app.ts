import { Hono } from 'hono';
import { type AppEnv, identify } from './auth.ts';
import type { DB } from './db.ts';
import { coreRoutes } from './routes/core.ts';
import { deviceRoutes } from './routes/devices.ts';
import { registerFeatures } from './features.ts';

/** Build the HTTP app around a database (tests pass an in-memory DB). */
export function createApp(db: DB) {
  const app = new Hono<AppEnv>();
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: 'internal' }, 500);
  });
  app.use('*', async (c, next) => {
    c.set('db', db);
    await next();
  });
  app.use('/api/*', identify());
  app.get('/api/health', (c) => c.json({ ok: true }));
  app.route('/api', coreRoutes());
  app.route('/api', deviceRoutes());
  registerFeatures(app, db);
  return app;
}
