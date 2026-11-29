import type { Server } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import { onChange } from './changes.ts';
import type { DB } from './db.ts';
import { rowToDevice } from './repo.ts';
import { sha256 } from './security.ts';

/**
 * Realtime nudges. The socket carries only "something changed up to seq N" – devices then pull
 * /api/sync. Data integrity never depends on the socket: if it drops, the next pull catches up.
 *
 * Protocol: client connects to /rt and sends {"type":"auth","token":"<device token>"} within 5s.
 */
export function attachRealtime(server: Server, db: DB) {
  const wss = new WebSocketServer({ server, path: '/rt' });
  const clients = new Map<WebSocket, { deviceId: string; branchId: string }>();

  wss.on('connection', (ws) => {
    const timer = setTimeout(() => ws.close(4001, 'auth_timeout'), 5000);
    ws.once('message', (raw) => {
      clearTimeout(timer);
      let msg: { type?: string; token?: string };
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return ws.close(4000, 'bad_message');
      }
      if (msg.type !== 'auth' || !msg.token) return ws.close(4001, 'auth_required');
      const r = db.prepare('SELECT * FROM devices WHERE token_hash = ?').get(sha256(msg.token)) as Record<string, unknown> | undefined;
      const d = r && rowToDevice(r);
      if (!d || d.status !== 'active') return ws.close(4003, 'device_revoked');
      clients.set(ws, { deviceId: d.id, branchId: d.branchId });
      ws.send(JSON.stringify({ type: 'ready', deviceId: d.id }));
    });
    ws.on('close', () => clients.delete(ws));
    ws.on('error', () => clients.delete(ws));
  });

  const off = onChange((e) => {
    for (const [ws, info] of clients) {
      if (e.entity === 'device' && e.entityId === info.deviceId && (e.data as { status?: string } | null)?.status === 'revoked') {
        ws.send(JSON.stringify({ type: 'revoked' }));
        ws.close(4003, 'device_revoked');
        continue;
      }
      if (e.branchId === null || e.branchId === info.branchId) ws.send(JSON.stringify({ type: 'change', seq: e.seq, entity: e.entity }));
    }
  });

  return { wss, close: () => { off(); wss.close(); } };
}
