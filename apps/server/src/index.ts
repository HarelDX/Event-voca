import { serve } from '@hono/node-server';
import type { Server } from 'node:http';
import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { attachRealtime } from './realtime.ts';
import { seed } from './seed.ts';

const db = openDb(process.env.DB_PATH ?? 'event-voca.db');
seed(db);
const app = createApp(db);
const port = Number(process.env.PORT ?? 8787);
const server = serve({ fetch: app.fetch, port }, (i) => console.log(`event-voca server on :${i.port}`));
attachRealtime(server as Server, db);
