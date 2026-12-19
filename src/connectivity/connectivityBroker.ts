import {
  getOutboxPackets,
  ingestIncomingPacket,
  saveOutgoingPacket,
  updatePacketDeliveryState,
  type DeliveryState,
  type FamilyPacketEnvelope,
} from '../storage/familyLocalStore';
import { getResilienceCapabilities, type ResilienceCapabilities } from '../services/nativeBridge';

export type TransportKind =
  | 'internet-ip'
  | 'satellite-ip'
  | 'carrier-satellite-message'
  | 'nearby-wifi'
  | 'wifi-direct'
  | 'wifi-aware'
  | 'bluetooth-ble'
  | 'lorawan-mesh'
  | 'local-family-node'
  | 'physical-transfer';

export type TransportCapability =
  | 'text'
  | 'coordinates'
  | 'small-file'
  | 'large-file'
  | 'audio-call'
  | 'video-call'
  | 'sync'
  | 'discovery';

export interface TransportStatus {
  kind: TransportKind;
  label: string;
  available: boolean;
  capabilities: TransportCapability[];
  estimatedBandwidthClass: 'tiny' | 'low' | 'medium' | 'high' | 'unknown';
  metered: boolean;
  requiresUserAction: boolean;
  lastSeenAt?: number;
  reasonUnavailable?: string;
}

export interface SendBrokerResult {
  packet: FamilyPacketEnvelope;
  state: DeliveryState;
  usedTransport?: TransportKind;
}

export interface FamilyTransport {
  kind: TransportKind;
  getStatus(): Promise<TransportStatus>;
  sendPacket?(packet: FamilyPacketEnvelope): Promise<{ accepted: boolean; state: DeliveryState; note?: string }>;
}

const SAT_IP_PREF_KEY = 'fp_satellite_ip_mode';
const FAMILYNODE_URL_KEY = 'fp_familynode_url';

export function getSatelliteIpMode(): boolean {
  try {
    return localStorage.getItem(SAT_IP_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSatelliteIpMode(enabled: boolean): void {
  try {
    localStorage.setItem(SAT_IP_PREF_KEY, enabled ? 'true' : 'false');
  } catch {}
}

export function getFamilyNodeUrl(): string {
  try {
    return localStorage.getItem(FAMILYNODE_URL_KEY) || '';
  } catch {
    return '';
  }
}

export function setFamilyNodeUrl(url: string): void {
  try {
    const clean = url.trim().replace(/\/$/, '');
    if (clean) localStorage.setItem(FAMILYNODE_URL_KEY, clean);
    else localStorage.removeItem(FAMILYNODE_URL_KEY);
  } catch {}
}

// Compact store-carry-forward envelope serializer (QR / NFC / USB file exchange) - JSON
export function encodePortableTransferBundle(packets: FamilyPacketEnvelope[]): string {
  const safeList = packets.slice(0, 20).map((p) => ({
    ...p,
    hopLimit: Math.max(0, p.hopLimit - 1),
  }));
  const json = JSON.stringify({ v: 1, fpBundle: true, packets: safeList });
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `FP-CARRY1:${btoa(bin)}`;
}

// CBOR encoding/decoding for bandwidth-constrained transports (LoRa, SMS, BLE)
let cborEncode: ((data: any) => Uint8Array) | null = null;
let cborDecode: ((bytes: Uint8Array) => any) | null = null;

async function getCbor(): Promise<{ encode: (data: any) => Uint8Array; decode: (bytes: Uint8Array) => any }> {
  if (cborEncode && cborDecode) return { encode: cborEncode, decode: cborDecode };
  try {
    const cbor = await import('cbor2');
    cborEncode = (data: any) => new Uint8Array(cbor.encode(data));
    cborDecode = (bytes: Uint8Array) => cbor.decode(bytes);
    return { encode: cborEncode!, decode: cborDecode! };
  } catch {
    // Fallback: JSON-based encoding if CBOR not available
    cborEncode = (data: any) => new TextEncoder().encode(JSON.stringify(data));
    cborDecode = (bytes: Uint8Array) => JSON.parse(new TextDecoder().decode(bytes));
    return { encode: cborEncode!, decode: cborDecode! };
  }
}

export async function encodeCborEnvelope(packet: FamilyPacketEnvelope): Promise<string> {
  const { encode } = await getCbor();
  // Strip verbose fields for CBOR efficiency
  const minimal = {
    pv: 1,
    pid: packet.packetId,
    fid: packet.familyId,
    sdi: packet.senderDeviceId,
    sn: packet.senderName,
    t: packet.topic,
    ca: packet.createdAt,
    ea: packet.expiresAt,
    pr: packet.priority,
    hl: packet.hopLimit,
    pt: packet.payloadType,
    ch: packet.contentHash,
    b: packet.body,
    s: packet.state,
    le: packet.lastError,
    rb: packet.relayedBy,
  };
  const bytes = encode(minimal);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `FP-CBOR1:${btoa(bin)}`;
}

export async function decodeCborEnvelope(raw: string): Promise<FamilyPacketEnvelope | null> {
  const trimmed = raw.trim();
  const b64 = trimmed.startsWith('FP-CBOR1:') ? trimmed.slice('FP-CBOR1:'.length) : trimmed;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const { decode } = await getCbor();
  const m = decode(bytes);
  if (!m || m.pv !== 1) return null;
  return {
    protocolVersion: 1,
    packetId: m.pid,
    familyId: m.fid,
    senderDeviceId: m.sdi,
    senderName: m.sn,
    topic: m.t,
    createdAt: m.ca,
    expiresAt: m.ea,
    priority: m.pr,
    hopLimit: m.hl,
    payloadType: m.pt,
    contentHash: m.ch,
    body: m.b,
    state: m.s,
    lastError: m.le,
    relayedBy: m.rb,
  };
}

export async function importPortableTransferBundle(
  rawBundle: string,
  activeFamilyId: string,
  carrierLabel = 'Peer Transfer'
): Promise<{ imported: number; duplicates: number; rejected: number }> {
  const trimmed = rawBundle.trim();
  const b64 = trimmed.startsWith('FP-CARRY1:') ? trimmed.slice('FP-CARRY1:'.length) : trimmed;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  if (!parsed?.fpBundle || !Array.isArray(parsed.packets)) {
    throw new Error('Invalid FamilyPlayer carry-forward bundle.');
  }

  let imported = 0;
  let duplicates = 0;
  let rejected = 0;
  for (const pkt of parsed.packets as FamilyPacketEnvelope[]) {
    const res = await ingestIncomingPacket({ ...pkt, relayedBy: carrierLabel }, activeFamilyId);
    if (res.accepted) imported++;
    else if (res.duplicate) duplicates++;
    else rejected++;
  }
  return { imported, duplicates, rejected };
}

export class ConnectivityBroker {
  private cloudSendHandler: ((pkt: FamilyPacketEnvelope) => Promise<boolean>) | null = null;
  private peerSendHandler: ((pkt: FamilyPacketEnvelope) => Promise<boolean>) | null = null;
  private exponentialBackoffDelay = 1000; // ms, base for exponential backoff

  registerCloudHandler(fn: (pkt: FamilyPacketEnvelope) => Promise<boolean>): void {
    this.cloudSendHandler = fn;
  }

  registerPeerHandler(fn: (pkt: FamilyPacketEnvelope) => Promise<boolean>): void {
    this.peerSendHandler = fn;
  }

  async inspectAllTransports(): Promise<TransportStatus[]> {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : false;
    const satIpMode = getSatelliteIpMode();
    const familyNodeUrl = getFamilyNodeUrl();
    const caps: ResilienceCapabilities = await getResilienceCapabilities();

    let nodeReachable = false;
    if (familyNodeUrl) {
      try {
        const res = await fetch(`${familyNodeUrl}/health`, {
          signal: AbortSignal.timeout(1500),
        });
        nodeReachable = res.ok;
      } catch {
        nodeReachable = false;
      }
    }

    const activeIpKind: TransportKind = satIpMode ? 'satellite-ip' : 'internet-ip';
    const ipStatus: TransportStatus = {
      kind: activeIpKind,
      label: satIpMode ? 'Satellite Terminal IP Uplink' : 'Internet / Mobile / Wi-Fi IP',
      available: online,
      capabilities: satIpMode
        ? ['text', 'coordinates', 'small-file', 'audio-call', 'sync']
        : ['text', 'coordinates', 'small-file', 'large-file', 'audio-call', 'video-call', 'sync'],
      estimatedBandwidthClass: online ? (satIpMode ? 'low' : 'high') : 'unknown',
      metered: satIpMode,
      requiresUserAction: false,
      lastSeenAt: online ? Date.now() : undefined,
      reasonUnavailable: online ? undefined : 'Network / DNS offline on this device',
    };

    const nodeStatus: TransportStatus = {
      kind: 'local-family-node',
      label: 'Local FamilyNode LAN Server',
      available: nodeReachable,
      capabilities: ['text', 'coordinates', 'small-file', 'large-file', 'sync'],
      estimatedBandwidthClass: nodeReachable ? 'high' : 'unknown',
      metered: false,
      requiresUserAction: false,
      reasonUnavailable: familyNodeUrl
        ? nodeReachable
          ? undefined
          : `Unreachable at ${familyNodeUrl}`
        : 'No local FamilyNode LAN IP configured',
    };

    const lanPeerStatus: TransportStatus = {
      kind: 'nearby-wifi',
      label: 'Serverless Hotspot / LAN WebRTC Peer',
      available: !!this.peerSendHandler,
      capabilities: ['text', 'coordinates', 'small-file'],
      estimatedBandwidthClass: this.peerSendHandler ? 'medium' : 'unknown',
      metered: false,
      requiresUserAction: !this.peerSendHandler,
      reasonUnavailable: this.peerSendHandler
        ? undefined
        : 'Requires manual Offer/Answer peer pairing over local Wi-Fi/Hotspot',
    };

    const d2dStatus: TransportStatus = {
      kind: 'carrier-satellite-message',
      label: 'OS Messages / Satellite SMS Handoff',
      available: true,
      capabilities: ['text', 'coordinates'],
      estimatedBandwidthClass: 'tiny',
      metered: true,
      requiresUserAction: true,
      reasonUnavailable: caps.androidApiLevel >= 35
        ? 'Opens native OS Messages (carrier/handset D2D hardware determines satellite availability)'
        : 'Opens native OS SMS handoff; GNSS coordinates never imply direct satellite messaging',
    };

    const nativeRadios: TransportStatus[] = [
      {
        kind: 'wifi-direct',
        label: 'Hardware Wi-Fi Direct / P2P',
        available: caps.wifiDirectSupported,
        capabilities: caps.wifiDirectSupported ? ['text', 'coordinates', 'small-file', 'discovery'] : [],
        estimatedBandwidthClass: caps.wifiDirectSupported ? 'medium' : 'unknown',
        metered: false,
        requiresUserAction: true,
        reasonUnavailable: caps.wifiDirectSupported
          ? 'Hardware supported; pair via Nearby/Direct flow'
          : 'Not exposed by Web/PWA sandbox without native Android/iOS build',
      },
      {
        kind: 'bluetooth-ble',
        label: 'Hardware Bluetooth Low Energy',
        available: caps.bleSupported,
        capabilities: caps.bleSupported ? ['text', 'coordinates', 'discovery'] : [],
        estimatedBandwidthClass: 'tiny',
        metered: false,
        requiresUserAction: true,
        reasonUnavailable: caps.bleSupported
          ? 'BLE adapter present on device'
          : 'BLE radio API unavailable in current runtime',
      },
      {
        kind: 'lorawan-mesh',
        label: 'External LoRa / Meshtastic Accessory',
        available: false,
        capabilities: [],
        estimatedBandwidthClass: 'tiny',
        metered: false,
        requiresUserAction: true,
        reasonUnavailable: 'No paired external LoRa/Meshtastic radio detected (text/GPS only when attached)',
      },
      {
        kind: 'physical-transfer',
        label: 'Encrypted Store-Carry-Forward (QR / File)',
        available: true,
        capabilities: ['text', 'coordinates', 'small-file'],
        estimatedBandwidthClass: 'tiny',
        metered: false,
        requiresUserAction: true,
      },
    ];

    return [ipStatus, nodeStatus, lanPeerStatus, d2dStatus, ...nativeRadios];
  }

  async sendResilientPacket(input: {
    packetId: string;
    familyId: string;
    senderDeviceId: string;
    senderName: string;
    topic: FamilyPacketEnvelope['topic'];
    priority: FamilyPacketEnvelope['priority'];
    body: string;
    ttlMs?: number;
  }): Promise<SendBrokerResult> {
    const now = Date.now();
    const ttl = input.ttlMs ?? 7 * 24 * 60 * 60 * 1000;
    const saved = await saveOutgoingPacket({
      packetId: input.packetId,
      familyId: input.familyId,
      senderDeviceId: input.senderDeviceId,
      senderName: input.senderName,
      topic: input.topic,
      createdAt: now,
      expiresAt: now + ttl,
      priority: input.priority,
      hopLimit: 5,
      payloadType: 'text/plain',
      body: input.body,
      state: 'saved_local',
    });

    return await this.attemptDeliverPacket(saved);
  }

  async attemptDeliverPacket(pkt: FamilyPacketEnvelope): Promise<SendBrokerResult> {
    if (pkt.expiresAt > 0 && pkt.expiresAt < Date.now()) {
      await updatePacketDeliveryState(pkt.packetId, 'expired');
      return { packet: { ...pkt, state: 'expired' }, state: 'expired' };
    }

    // Exponential backoff helper
    const backoffWait = (attempt: number): Promise<void> =>
      new Promise((resolve) => setTimeout(resolve, this.exponentialBackoffDelay * Math.pow(2, attempt)));

    // Priority 1: Active LAN / Hotspot Direct Peer channel
    if (this.peerSendHandler) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await backoffWait(attempt);
          const okActual = await this.peerSendHandler(pkt);
          if (okActual) {
            const updated = await updatePacketDeliveryState(pkt.packetId, 'delivered_device', {
              relayedBy: 'LAN Peer',
            });
            return {
              packet: updated || pkt,
              state: 'delivered_device',
              usedTransport: 'nearby-wifi',
            };
          }
        } catch {}
      }
    }

    // Priority 2: Configured Local FamilyNode LAN server (if online WAN is down)
    const nodeUrl = getFamilyNodeUrl();
    if (nodeUrl) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await backoffWait(attempt);
          const res = await fetch(`${nodeUrl}/packets`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pkt),
            signal: AbortSignal.timeout(2500),
          });
          if (res.ok) {
            const updated = await updatePacketDeliveryState(pkt.packetId, 'relayed', {
              relayedBy: 'FamilyNode',
            });
            return {
              packet: updated || pkt,
              state: 'relayed',
              usedTransport: 'local-family-node',
            };
          }
        } catch {}
      }
    }

    // Priority 3: Internet / Satellite IP Cloud Relay (relayed until recipient acknowledges)
    const online = typeof navigator !== 'undefined' ? navigator.onLine : false;
    if (online && this.cloudSendHandler) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await backoffWait(attempt);
          const ok = await this.cloudSendHandler(pkt);
          if (ok) {
            const updated = await updatePacketDeliveryState(pkt.packetId, 'relayed', {
              relayedBy: getSatelliteIpMode() ? 'Satellite IP' : 'Cloud Relay',
            });
            return {
              packet: updated || pkt,
              state: 'relayed',
              usedTransport: getSatelliteIpMode() ? 'satellite-ip' : 'internet-ip',
            };
          }
        } catch {}
      }
    }

    // Offline / no route: cleanly stay queued on local durable database
    const queued = await updatePacketDeliveryState(pkt.packetId, 'queued', {
      lastError: online ? 'Relay unreachable; queued locally' : 'No active route; waiting offline',
    });
    return {
      packet: queued || { ...pkt, state: 'queued' },
      state: 'queued',
    };
  }

  async flushQueuedPackets(): Promise<{ attempted: number; relayed: number; expired: number }> {
    const packets = await getOutboxPackets();
    let attempted = 0;
    let relayed = 0;
    let expired = 0;

    for (const pkt of packets) {
      if (pkt.state === 'delivered_device' || pkt.state === 'acknowledged') continue;
      if (pkt.state === 'expired') {
        expired++;
        continue;
      }
      attempted++;
      const res = await this.attemptDeliverPacket(pkt);
      if (res.state === 'relayed' || res.state === 'delivered_device') {
        relayed++;
      } else if (res.state === 'expired') {
        expired++;
      }
    }
    return { attempted, relayed, expired };
  }
}

export const connectivityBroker = new ConnectivityBroker();
