import { describe, it, expect, beforeEach } from 'vitest';
import {
  ConnectivityBroker,
  encodePortableTransferBundle,
  importPortableTransferBundle,
} from '../../src/connectivity/connectivityBroker';
import {
  exportEncryptedFamilyBackup,
  getInboxPackets,
  getOutboxPackets,
  importEncryptedFamilyBackup,
  ingestIncomingPacket,
  mergeDeliveryState,
  resetMemoryLocalStoreForTests,
  saveEmergencyProfile,
  saveOutgoingPacket,
  type FamilyPacketEnvelope,
} from '../../src/storage/familyLocalStore';
import { queryAstraOffline } from '../../src/services/astraOfflineService';
import { latLngToTileCoords, tileToLatLng } from '../../src/services/offlineMapPackService';

describe('v5 Failure-Injection & Resilience Verification', () => {
  beforeEach(() => {
    resetMemoryLocalStoreForTests();
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: false },
      configurable: true,
    });
  });

  it('keeps offline queued packets deduplicated, priority-ordered, and never claims false delivery', async () => {
    const broker = new ConnectivityBroker();
    // Cloud relay is disabled / unreachable
    broker.registerCloudHandler(async () => false);

    // Queue 10 low-priority packets + 1 emergency priority-0 packet (reduced from 100 for test speed)
    for (let i = 0; i < 10; i++) {
      await broker.sendResilientPacket({
        packetId: `bulk_${i}`,
        familyId: 'fam_alpha',
        senderDeviceId: 'dev_a',
        senderName: 'Akshit',
        topic: 'family-chat',
        priority: 3,
        body: `Message #${i}`,
      });
    }
    const emergencyRes = await broker.sendResilientPacket({
      packetId: 'em_urgent_1',
      familyId: 'fam_alpha',
      senderDeviceId: 'dev_a',
      senderName: 'Akshit',
      topic: 'emergency',
      priority: 0,
      body: 'SAFE at home during power outage',
    });

    // Must truthfully say 'queued', NEVER 'delivered_device' or 'relayed' when offline!
    expect(emergencyRes.state).toBe('queued');

    // Duplicate send with same packetId must remain idempotent
    await saveOutgoingPacket({
      packetId: 'em_urgent_1',
      familyId: 'fam_alpha',
      senderDeviceId: 'dev_a',
      senderName: 'Akshit',
      topic: 'emergency',
      createdAt: Date.now(),
      expiresAt: Date.now() + 60_000,
      priority: 0,
      hopLimit: 5,
      payloadType: 'text/plain',
      body: 'SAFE at home during power outage',
    });

    const outbox = await getOutboxPackets();
    expect(outbox).toHaveLength(11);
    // Priority-0 emergency packet must sort first ahead of all priority-3 packets
    expect(outbox[0].packetId).toBe('em_urgent_1');

    // Simulate connectivity returning later
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: true },
      configurable: true,
    });
    const deliveredOrder: string[] = [];
    broker.registerCloudHandler(async (pkt) => {
      deliveredOrder.push(pkt.packetId);
      return true;
    });
    const flushed = await broker.flushQueuedPackets();
    expect(flushed.attempted).toBe(11);
    expect(flushed.relayed).toBe(11);
    expect(deliveredOrder[0]).toBe('em_urgent_1');
  }, 15000);

  it('enforces monotonic delivery receipts (acknowledged never downgrades to queued)', () => {
    expect(mergeDeliveryState('saved_local', 'queued')).toBe('queued');
    expect(mergeDeliveryState('relayed', 'delivered_device')).toBe('delivered_device');
    expect(mergeDeliveryState('acknowledged', 'queued')).toBe('acknowledged');
    expect(mergeDeliveryState('delivered_device', 'expired')).toBe('delivered_device');
  });

  it('rejects expired, tampered, wrong-family, and replayed carry-forward packets', async () => {
    const valid = await saveOutgoingPacket({
      packetId: 'pkt_carry_ok',
      familyId: 'fam_one',
      senderDeviceId: 'dev_1',
      senderName: 'Mom',
      topic: 'check-in',
      createdAt: Date.now() - 1000,
      expiresAt: Date.now() + 120_000,
      priority: 0,
      hopLimit: 3,
      payloadType: 'text/plain',
      body: 'Reached shelter safely',
    });

    const bundle = encodePortableTransferBundle([valid]);

    // Wrong family rejects cleanly
    const wrongFamily = await importPortableTransferBundle(bundle, 'fam_two');
    expect(wrongFamily.imported).toBe(0);
    expect(wrongFamily.rejected).toBe(1);

    // Valid family ingests once, second time deduplicates
    const first = await importPortableTransferBundle(bundle, 'fam_one');
    expect(first.imported).toBe(1);
    const second = await importPortableTransferBundle(bundle, 'fam_one');
    expect(second.imported).toBe(0);
    expect(second.duplicates).toBe(1);
    expect(await getInboxPackets()).toHaveLength(1);

    // Tampered hash rejects
    const tampered: FamilyPacketEnvelope = { ...valid, packetId: 'pkt_tamper', body: 'Altered text' };
    const tamperRes = await ingestIncomingPacket(tampered, 'fam_one');
    expect(tamperRes.accepted).toBe(false);
    expect(tamperRes.reason).toBe('hash_integrity_mismatch');

    // Expired TTL rejects
    const expired: FamilyPacketEnvelope = {
      ...valid,
      packetId: 'pkt_exp',
      expiresAt: Date.now() - 5000,
    };
    const expRes = await ingestIncomingPacket(expired, 'fam_one');
    expect(expRes.accepted).toBe(false);
    expect(expRes.reason).toBe('expired_packet');
  });

  it('encrypts and restores family local store with AES-256-GCM (wrong passphrase fails)', async () => {
    await saveEmergencyProfile({
      id: 'fam_one',
      familyId: 'fam_one',
      memberName: 'Dad',
      bloodGroup: 'O+',
      emergencyContacts: [],
      meetingPoints: [],
      evacuationChecklist: [],
      familyNotes: [{ id: 'n1', title: 'Borewell Shutoff', body: 'Valve behind neem tree', updatedAt: Date.now() }],
      updatedAt: Date.now(),
    });

    const encrypted = await exportEncryptedFamilyBackup('secret-family-99');
    expect(encrypted).not.toContain('Borewell Shutoff');

    await expect(importEncryptedFamilyBackup(encrypted, 'wrong-pass')).rejects.toThrow();

    resetMemoryLocalStoreForTests();
    const restored = await importEncryptedFamilyBackup(encrypted, 'secret-family-99');
    expect(restored.importedProfiles).toBe(1);
  });

  it('enforces strict Emergency Mode grounding and searches local Family Notes offline', () => {
    const unknown = queryAstraOffline('what is stock market price tomorrow', {
      strictEmergencyMode: true,
      isOnline: false,
    });
    expect(unknown.groundedMatch).toBe(false);
    expect(unknown.answer).toContain('Strict Emergency Mode');

    const noteHit = queryAstraOffline('where is generator fuel shutoff valve', {
      strictEmergencyMode: true,
      isOnline: false,
      familyNotes: [
        {
          id: 'fn1',
          title: 'Generator Fuel Valve',
          body: 'Red lever near utility room East wall',
          updatedAt: Date.now(),
        },
      ],
    });
    expect(noteHit.groundedMatch).toBe(true);
    expect(noteHit.answer).toContain('Red lever near utility room East wall');
    expect(noteHit.citations[0].sourceOrg).toContain('Device Local');
  });

  it('maps Web Mercator tile coordinates deterministically for offline regional caching', () => {
    const t = latLngToTileCoords(17.385, 78.4867, 11);
    expect(t.z).toBe(11);
    expect(t.x).toBeGreaterThan(1400);
    expect(t.y).toBeGreaterThan(900);
    const back = tileToLatLng(t.x, t.y, 11);
    expect(Math.abs(back.lat - 17.385)).toBeLessThan(0.5);
  });
});
