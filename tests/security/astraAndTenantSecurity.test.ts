import { describe, it, expect, beforeEach } from 'vitest';
import {
  bearingToCardinal,
  buildSmsSosUri,
  calculateBearingDeg,
  decodeSosPacket,
  encodeSosPacket,
  enqueueOfflineItem,
  getOfflineOutbox,
  haversineKm,
  queryAstraOffline,
  removeOfflineOutboxIds,
} from '../../src/services/astraOfflineService';
import {
  clearCustomDevicePin,
  hasCustomDevicePin,
  setCustomDevicePin,
  verifyDevicePin,
} from '../../src/lib/adminAuth';
import { isSafeHttpUrl, normalizeMediaLink } from '../../src/services/linkNormalizer';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
}

describe('Astra Offline GNSS & Serverless Engine', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: makeMemoryStorage(),
      configurable: true,
    });
  });

  it('computes accurate Haversine distance and cardinal bearing between AP hubs', () => {
    // Hyderabad (17.385, 78.4867) -> Vijayawada (16.5062, 80.6480) ~249 km ESE
    const km = haversineKm(17.385, 78.4867, 16.5062, 80.648);
    expect(km).toBeGreaterThan(240);
    expect(km).toBeLessThan(260);
    const deg = calculateBearingDeg(17.385, 78.4867, 16.5062, 80.648);
    expect(bearingToCardinal(deg)).toBe('SE');
  });

  it('encodes compact <160-byte FP-SOS packet and decodes safely', () => {
    const packet = encodeSosPacket({
      name: 'Akshit',
      roomCode: 'NGRK99',
      lat: 14.44261,
      lng: 79.98652,
      accuracyM: 12,
      batteryPct: 48,
      status: 'SAFE',
      note: 'At Nellore Municipal School',
      ts: 1797622744000,
    });
    expect(packet.length).toBeLessThanOrEqual(160);
    const decoded = decodeSosPacket(packet);
    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe('Akshit');
    expect(decoded?.status).toBe('SAFE');
    expect(decoded?.lat).toBeCloseTo(14.44261, 4);
    expect(decoded?.batteryPct).toBe(48);
  });

  it('rejects malformed or out-of-range coordinates in SOS packets', () => {
    expect(decodeSosPacket('FP-SOS|1|Bad|999.0,78.0|10|50|SAFE|ROOM|1700000000|hi')).toBeNull();
    expect(decodeSosPacket('random untrusted text')).toBeNull();
  });

  it('sanitizes telephone target in sms: URI', () => {
    const uri = buildSmsSosUri('FP-SOS|1|A|14.4,79.9|||SAFE||100|ok', '+91 98480-12345;ext=9');
    expect(uri.startsWith('sms:+9198480123459?body=')).toBe(true);
  });

  it('answers first-aid / ORS / GNSS queries deterministically with 0 network', () => {
    const ors = queryAstraOffline('how to boil water and make homemade ORS', {
      myLat: 14.4426,
      myLng: 79.9865,
      batteryPct: 62,
      isOnline: false,
    });
    expect(ors.mode).toBe('OFFLINE_SERVERLESS_ENGINE');
    expect(ors.answer).toContain('6 level teaspoons sugar');

    const nav = queryAstraOffline('where am i nearest city gps', {
      myLat: 14.4426,
      myLng: 79.9865,
      isOnline: false,
    });
    expect(nav.answer).toContain('Nellore');
  });

  it('persists and clears offline outbox queue items', () => {
    const item = enqueueOfflineItem({
      kind: 'chat',
      roomId: 'room_1',
      channelId: 'family_group',
      body: 'Safe at home during power outage',
    });
    expect(getOfflineOutbox()).toHaveLength(1);
    removeOfflineOutboxIds([item.id]);
    expect(getOfflineOutbox()).toHaveLength(0);
  });
});

describe('Security Boundaries: Admin PIN & URL Validation', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: makeMemoryStorage(),
      configurable: true,
    });
  });

  it('never authenticates against a hardcoded default client password', async () => {
    expect(hasCustomDevicePin()).toBe(false);
    expect(await verifyDevicePin('FamilyPlayer#2026')).toBe(false);
    expect(await verifyDevicePin('')).toBe(false);

    await setCustomDevicePin('8426');
    expect(hasCustomDevicePin()).toBe(true);
    expect(await verifyDevicePin('8426')).toBe(true);
    expect(await verifyDevicePin('0000')).toBe(false);

    clearCustomDevicePin();
    expect(hasCustomDevicePin()).toBe(false);
  });

  it('blocks non-http/https schemes across URL validators', () => {
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('file:///etc/passwd')).toBe(false);
    expect(isSafeHttpUrl('https://cdn.example.com/movie.mp4')).toBe(true);
    expect(() => normalizeMediaLink('data:text/html,<script>alert(1)</script>')).toThrow();
  });
});
