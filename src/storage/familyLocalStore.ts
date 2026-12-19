// Transactional Local-First Database (IndexedDB on Web/PWA/Capacitor + Safe Memory Mirror Fallback)

export type DeliveryState =
  | 'saved_local'
  | 'queued'
  | 'relayed'
  | 'delivered_device'
  | 'acknowledged'
  | 'expired';

const STATE_RANK: Record<DeliveryState, number> = {
  saved_local: 1,
  queued: 2,
  relayed: 3,
  delivered_device: 4,
  acknowledged: 5,
  expired: 6,
};

export interface FamilyPacketEnvelope {
  protocolVersion: 1;
  packetId: string;
  familyId: string;
  senderDeviceId: string;
  senderName: string;
  recipientMemberId?: string;
  topic: 'family-chat' | 'emergency' | 'check-in' | 'location' | 'sync' | 'receipt';
  createdAt: number;
  expiresAt: number;
  priority: 0 | 1 | 2 | 3; // 0 = emergency, 3 = bulk
  hopLimit: number;
  payloadType: 'text/plain' | 'application/json';
  contentHash: string;
  body: string;
  state: DeliveryState;
  lastError?: string;
  relayedBy?: string;
}

export interface EmergencyProfileRecord {
  id: string;
  familyId: string;
  memberName: string;
  bloodGroup?: string;
  allergiesMedNotes?: string;
  emergencyContacts: { name: string; phone: string; relation: string }[];
  meetingPoints: { id: string; name: string; lat: number; lng: number; notes?: string }[];
  outOfAreaContact?: string;
  evacuationChecklist: { id: string; label: string; checked: boolean }[];
  familyNotes: { id: string; title: string; body: string; updatedAt: number }[];
  updatedAt: number;
}

export interface CachedMapRegionMeta {
  id: string;
  name: string;
  centerLat: number;
  centerLng: number;
  minZoom: number;
  maxZoom: number;
  tileCount: number;
  bytes: number;
  attribution: string;
  downloadedAt: number;
}

const DB_NAME = 'familyplayer_v5_local_db';
const DB_VERSION = 1;

const STORES = [
  'outbox_packets',
  'inbox_packets',
  'delivery_receipts',
  'emergency_profiles',
  'map_regions',
  'map_tiles',
  'assistant_sessions',
  'kv_meta',
] as const;

type StoreName = (typeof STORES)[number];

// Fallback storage for non-browser test runners where indexedDB may not exist
const memoryStores = new Map<StoreName, Map<string, any>>();
for (const s of STORES) memoryStores.set(s, new Map());

let dbPromise: Promise<IDBDatabase | null> | null = null;

export function resetMemoryLocalStoreForTests(): void {
  for (const s of STORES) memoryStores.set(s, new Map());
}

export function mergeDeliveryState(current: DeliveryState, incoming: DeliveryState): DeliveryState {
  if (incoming === 'expired' && STATE_RANK[current] >= STATE_RANK.delivered_device) {
    return current;
  }
  return STATE_RANK[incoming] >= STATE_RANK[current] ? incoming : current;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openFamilyDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: 'id' });
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbPut<T extends { id: string }>(store: StoreName, record: T): Promise<void> {
  memoryStores.get(store)?.set(record.id, record);
  const db = await openFamilyDb();
  if (!db) return;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
  }).catch(() => {});
}

async function idbGet<T>(store: StoreName, id: string): Promise<T | null> {
  const db = await openFamilyDb();
  if (!db) {
    return (memoryStores.get(store)?.get(id) as T) || null;
  }
  return await new Promise<T | null>((resolve) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(id);
    req.onsuccess = () => resolve((req.result as T) || null);
    req.onerror = () => resolve((memoryStores.get(store)?.get(id) as T) || null);
  });
}

async function idbGetAll<T>(store: StoreName): Promise<T[]> {
  const db = await openFamilyDb();
  if (!db) {
    return Array.from(memoryStores.get(store)?.values() || []) as T[];
  }
  return await new Promise<T[]>((resolve) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as T[]) : []);
    req.onerror = () => resolve(Array.from(memoryStores.get(store)?.values() || []) as T[]);
  });
}

async function idbDelete(store: StoreName, id: string): Promise<void> {
  memoryStores.get(store)?.delete(id);
  const db = await openFamilyDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function requestPersistentLocalStorage(): Promise<{
  persisted: boolean;
  usageBytes: number;
  quotaBytes: number;
}> {
  let persisted = false;
  let usageBytes = 0;
  let quotaBytes = 0;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage) {
      if (typeof navigator.storage.persisted === 'function') {
        persisted = await navigator.storage.persisted();
      }
      if (!persisted && typeof navigator.storage.persist === 'function') {
        persisted = await navigator.storage.persist();
      }
      if (typeof navigator.storage.estimate === 'function') {
        const est = await navigator.storage.estimate();
        usageBytes = Number(est.usage || 0);
        quotaBytes = Number(est.quota || 0);
      }
    }
  } catch {}
  return { persisted, usageBytes, quotaBytes };
}

export async function computeContentHash(text: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest))
        .slice(0, 8)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {}
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function getOrCreateLocalDeviceId(): string {
  try {
    const k = 'fp_device_uuid_v5';
    const existing = localStorage.getItem(k);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(k, generated);
    return generated;
  } catch {
    return 'dev_local_ephemeral';
  }
}

export async function saveOutgoingPacket(
  pkt: Omit<FamilyPacketEnvelope, 'protocolVersion' | 'contentHash' | 'state'> & {
    state?: DeliveryState;
  }
): Promise<FamilyPacketEnvelope> {
  const hash = await computeContentHash(`${pkt.packetId}:${pkt.familyId}:${pkt.body}`);
  const existing = await idbGet<FamilyPacketEnvelope & { id: string }>('outbox_packets', pkt.packetId);
  const nextState = existing
    ? mergeDeliveryState(existing.state, pkt.state || 'queued')
    : pkt.state || 'saved_local';

  const record: FamilyPacketEnvelope & { id: string } = {
    ...pkt,
    id: pkt.packetId,
    protocolVersion: 1,
    contentHash: hash,
    state: nextState,
  };
  await idbPut('outbox_packets', record);
  return record;
}

export async function updatePacketDeliveryState(
  packetId: string,
  incoming: DeliveryState,
  meta?: { lastError?: string; relayedBy?: string }
): Promise<FamilyPacketEnvelope | null> {
  const existing = await idbGet<FamilyPacketEnvelope & { id: string }>('outbox_packets', packetId);
  if (!existing) return null;
  const merged = mergeDeliveryState(existing.state, incoming);
  const updated: FamilyPacketEnvelope & { id: string } = {
    ...existing,
    state: merged,
    lastError: meta?.lastError ?? existing.lastError,
    relayedBy: meta?.relayedBy ?? existing.relayedBy,
  };
  await idbPut('outbox_packets', updated);
  return updated;
}

export async function getOutboxPackets(): Promise<FamilyPacketEnvelope[]> {
  const list = await idbGetAll<FamilyPacketEnvelope>('outbox_packets');
  const now = Date.now();
  return list
    .map((p) =>
      p.expiresAt > 0 && p.expiresAt < now && STATE_RANK[p.state] < STATE_RANK.delivered_device
        ? { ...p, state: 'expired' as DeliveryState }
        : p
    )
    .sort((a, b) => a.priority - b.priority || b.createdAt - a.createdAt);
}

export async function deleteOutboxPacket(packetId: string): Promise<void> {
  await idbDelete('outbox_packets', packetId);
}

// Idempotent Anti-Replay Inbox Ingestion
export async function ingestIncomingPacket(
  pkt: FamilyPacketEnvelope,
  expectedFamilyId?: string
): Promise<{ accepted: boolean; duplicate?: boolean; reason?: string }> {
  if (!pkt?.packetId || !pkt.familyId || !pkt.body) {
    return { accepted: false, reason: 'malformed_packet' };
  }
  if (expectedFamilyId && pkt.familyId !== expectedFamilyId && !expectedFamilyId.startsWith('local_')) {
    return { accepted: false, reason: 'family_mismatch' };
  }
  const now = Date.now();
  if (pkt.expiresAt > 0 && pkt.expiresAt < now) {
    return { accepted: false, reason: 'expired_packet' };
  }
  if (pkt.hopLimit <= 0) {
    return { accepted: false, reason: 'hop_limit_exceeded' };
  }
  const expectedHash = await computeContentHash(`${pkt.packetId}:${pkt.familyId}:${pkt.body}`);
  if (pkt.contentHash && pkt.contentHash !== expectedHash) {
    return { accepted: false, reason: 'hash_integrity_mismatch' };
  }
  const dup = await idbGet<FamilyPacketEnvelope & { id: string }>('inbox_packets', pkt.packetId);
  if (dup) {
    return { accepted: false, duplicate: true, reason: 'duplicate_replay_ignored' };
  }
  await idbPut('inbox_packets', {
    ...pkt,
    id: pkt.packetId,
    state: 'delivered_device',
  });
  return { accepted: true };
}

export async function getInboxPackets(): Promise<FamilyPacketEnvelope[]> {
  const list = await idbGetAll<FamilyPacketEnvelope>('inbox_packets');
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

// Emergency Profile & Preparedness Kit Persistence
export async function saveEmergencyProfile(profile: EmergencyProfileRecord): Promise<void> {
  await idbPut('emergency_profiles', { ...profile, id: profile.familyId || 'default' });
}

export async function getEmergencyProfile(familyId: string): Promise<EmergencyProfileRecord | null> {
  return await idbGet<EmergencyProfileRecord>('emergency_profiles', familyId || 'default');
}

// Offline Raster Map Tile Cache + Metadata
export async function saveMapTileBlob(tileKey: string, dataUrl: string): Promise<void> {
  await idbPut('map_tiles', { id: tileKey, dataUrl, savedAt: Date.now() });
}

export async function getMapTileBlob(tileKey: string): Promise<string | null> {
  const row = await idbGet<{ id: string; dataUrl: string }>('map_tiles', tileKey);
  return row?.dataUrl || null;
}

export async function saveMapRegionMeta(meta: CachedMapRegionMeta): Promise<void> {
  await idbPut('map_regions', meta);
}

export async function getMapRegions(): Promise<CachedMapRegionMeta[]> {
  return await idbGetAll<CachedMapRegionMeta>('map_regions');
}

export async function deleteMapRegionMeta(regionId: string): Promise<void> {
  await idbDelete('map_regions', regionId);
}

// Encrypted Local Backup Export/Restore (AES-GCM-256 + PBKDF2 when passphrase set)
async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 100_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

function bytesToB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function exportEncryptedFamilyBackup(passphrase: string): Promise<string> {
  if (!passphrase || passphrase.trim().length < 4) {
    throw new Error('Passphrase must be at least 4 characters to encrypt backup.');
  }
  const snapshot = {
    v: 1,
    exportedAt: Date.now(),
    outbox: await getOutboxPackets(),
    inbox: await getInboxPackets(),
    emergencyProfiles: await idbGetAll<EmergencyProfileRecord>('emergency_profiles'),
    mapRegions: await getMapRegions(),
  };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase.trim(), salt);
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(snapshot))
    )
  );
  return JSON.stringify({
    alg: 'PBKDF2-AES-256-GCM',
    salt: bytesToB64(salt),
    iv: bytesToB64(iv),
    ct: bytesToB64(cipher),
  });
}

export async function importEncryptedFamilyBackup(
  rawBackupJson: string,
  passphrase: string
): Promise<{ importedOutbox: number; importedInbox: number; importedProfiles: number }> {
  const env = JSON.parse(rawBackupJson);
  if (env?.alg !== 'PBKDF2-AES-256-GCM' || !env.salt || !env.iv || !env.ct) {
    throw new Error('Unrecognized encrypted FamilyPlayer backup container.');
  }
  const key = await deriveAesKey(passphrase.trim(), b64ToBytes(env.salt));
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ToBytes(env.iv) as BufferSource },
    key,
    b64ToBytes(env.ct) as BufferSource
  );
  const snapshot = JSON.parse(new TextDecoder().decode(plainBuf));
  let importedOutbox = 0;
  let importedInbox = 0;
  let importedProfiles = 0;
  for (const p of snapshot.outbox || []) {
    await idbPut('outbox_packets', { ...p, id: p.packetId });
    importedOutbox++;
  }
  for (const p of snapshot.inbox || []) {
    await idbPut('inbox_packets', { ...p, id: p.packetId });
    importedInbox++;
  }
  for (const ep of snapshot.emergencyProfiles || []) {
    await idbPut('emergency_profiles', { ...ep, id: ep.familyId || 'default' });
    importedProfiles++;
  }
  return { importedOutbox, importedInbox, importedProfiles };
}
