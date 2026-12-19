#!/usr/bin/env node
// Optional Zero-Dependency FamilyNode LAN Relay & Store-Carry-Forward Node (v5 §8)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.FAMILYNODE_PORT || 8787);
const DATA_FILE = path.resolve(process.env.FAMILYNODE_DATA || './familynode-data.json');
const NODE_SHARED_KEY = process.env.FAMILYNODE_KEY || '';
const MAX_PACKETS = 2000;

function loadStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (Array.isArray(parsed.packets)) return parsed;
    }
  } catch {}
  return { packets: [] };
}

function saveStore(store) {
  const now = Date.now();
  store.packets = store.packets
    .filter((p) => !p.expiresAt || p.expiresAt > now)
    .slice(-MAX_PACKETS);
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2));
}

const store = loadStore();

function sendJson(res, status, obj) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-FamilyNode-Key',
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (NODE_SHARED_KEY && req.headers['x-familynode-key'] !== NODE_SHARED_KEY && req.url !== '/health') {
    sendJson(res, 401, { error: 'Unauthorized FamilyNode key' });
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && parsedUrl.pathname === '/health') {
    sendJson(res, 200, {
      ok: true,
      role: 'familynode-lan-relay',
      packetCount: store.packets.length,
      uptimeSec: Math.round(process.uptime()),
    });
    return;
  }

  if (req.method === 'GET' && parsedUrl.pathname === '/packets') {
    const familyId = parsedUrl.searchParams.get('familyId') || '';
    const now = Date.now();
    const list = store.packets.filter(
      (p) => (!familyId || p.familyId === familyId) && (!p.expiresAt || p.expiresAt > now)
    );
    sendJson(res, 200, { packets: list });
    return;
  }

  if (req.method === 'POST' && parsedUrl.pathname === '/packets') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 512 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        const pkt = JSON.parse(body);
        if (!pkt?.packetId || !pkt?.familyId || !pkt?.body) {
          sendJson(res, 400, { error: 'Missing required FamilyPacket fields' });
          return;
        }
        const exists = store.packets.some((p) => p.packetId === pkt.packetId);
        if (!exists) {
          store.packets.push({ ...pkt, relayedAt: Date.now() });
          saveStore(store);
        }
        sendJson(res, 200, { accepted: true, duplicate: exists, packetId: pkt.packetId });
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON payload' });
      }
    });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`FamilyNode LAN relay listening on http://0.0.0.0:${PORT}`);
});
