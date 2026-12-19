import {
  ASTRA_OFFLINE_KNOWLEDGE,
  INDIA_EMERGENCY_HELPLINES,
  OFFLINE_REGIONAL_WAYPOINTS,
  type OfflineKnowledgeEntry,
} from '../data/offlineEmergencyDataset';

export interface OfflineWaypoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  source: 'user_saved' | 'cached_family_pin' | 'sos_import' | 'regional_hub';
  accuracyM?: number;
  updatedAt: number;
  note?: string;
}

export interface SosPacketPayload {
  name: string;
  roomCode?: string;
  lat: number;
  lng: number;
  accuracyM?: number;
  batteryPct?: number;
  status: 'SAFE' | 'NEED_HELP' | 'MEDICAL' | 'MOVING';
  note?: string;
  ts: number;
}

export interface OfflineQueueItem {
  id: string;
  kind: 'chat' | 'sos_note';
  roomId: string;
  channelId: string;
  body: string;
  createdAt: number;
}

export interface AstraCitation {
  title: string;
  sourceOrg: string;
  revisionDate: string;
  staleWarning?: string;
}

export interface AstraResponse {
  title: string;
  answer: string;
  answerTe?: string;
  matchedCategories: string[];
  mode: 'OFFLINE_SERVERLESS_ENGINE';
  runtimeTelemetry: string;
  citations: AstraCitation[];
  groundedMatch: boolean;
}

const WAYPOINTS_KEY = 'fp_astra_offline_waypoints';
const OUTBOX_KEY = 'fp_astra_offline_outbox';
const LAST_FIX_KEY = 'fp_astra_last_gnss_fix';

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function bearingToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((deg % 360) / 45)) % 8;
  return dirs[idx];
}

export function formatDistanceLabel(km: number): string {
  if (!Number.isFinite(km)) return '--';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 100) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

export function saveLastGnssFix(fix: {
  lat: number;
  lng: number;
  accuracyM?: number;
  altitudeM?: number | null;
  ts: number;
}): void {
  try {
    localStorage.setItem(LAST_FIX_KEY, JSON.stringify(fix));
  } catch {}
}

export function getLastGnssFix(): {
  lat: number;
  lng: number;
  accuracyM?: number;
  altitudeM?: number | null;
  ts: number;
} | null {
  try {
    const raw = localStorage.getItem(LAST_FIX_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getOfflineWaypoints(): OfflineWaypoint[] {
  try {
    const raw = localStorage.getItem(WAYPOINTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as OfflineWaypoint[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertOfflineWaypoint(wp: OfflineWaypoint): OfflineWaypoint[] {
  const current = getOfflineWaypoints().filter((w) => w.id !== wp.id);
  const next = [wp, ...current].slice(0, 60);
  try {
    localStorage.setItem(WAYPOINTS_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function removeOfflineWaypoint(id: string): OfflineWaypoint[] {
  const next = getOfflineWaypoints().filter((w) => w.id !== id);
  try {
    localStorage.setItem(WAYPOINTS_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function getAllOfflineTargets(): OfflineWaypoint[] {
  const saved = getOfflineWaypoints();
  const regional: OfflineWaypoint[] = OFFLINE_REGIONAL_WAYPOINTS.map((c) => ({
    id: `city_${c.id}`,
    name: `${c.name} (${c.region})`,
    lat: c.lat,
    lng: c.lng,
    source: 'regional_hub',
    updatedAt: 0,
  }));
  return [...saved, ...regional];
}

// Compact <160-char SMS/Satellite/QR packet format:
// FP-SOS|1|<name>|<lat>,<lng>|<acc>|<bat>|<status>|<room>|<tsSec>|<note>
export function encodeSosPacket(p: SosPacketPayload): string {
  const sanitize = (v: string | undefined, max = 28) =>
    (v || '').replace(/[|\r\n]/g, ' ').trim().slice(0, max);
  const parts = [
    'FP-SOS',
    '1',
    sanitize(p.name, 18) || 'Member',
    `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`,
    p.accuracyM != null ? String(Math.round(p.accuracyM)) : '',
    p.batteryPct != null ? String(Math.round(p.batteryPct)) : '',
    p.status,
    sanitize(p.roomCode, 10),
    String(Math.floor(p.ts / 1000)),
    sanitize(p.note, 36),
  ];
  return parts.join('|');
}

export function decodeSosPacket(raw: string): SosPacketPayload | null {
  const line = raw.trim().split('\n').find((l) => l.trim().startsWith('FP-SOS|'));
  if (!line) return null;
  const parts = line.trim().split('|');
  if (parts.length < 7 || parts[0] !== 'FP-SOS') return null;
  const [latStr, lngStr] = (parts[3] || '').split(',');
  const lat = Number(latStr);
  const lng = Number(lngStr);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  const acc = parts[4] ? Number(parts[4]) : undefined;
  const bat = parts[5] ? Number(parts[5]) : undefined;
  const statusRaw = parts[6] as SosPacketPayload['status'];
  const status: SosPacketPayload['status'] = ['SAFE', 'NEED_HELP', 'MEDICAL', 'MOVING'].includes(statusRaw)
    ? statusRaw
    : 'SAFE';
  const tsSec = parts[8] ? Number(parts[8]) : Math.floor(Date.now() / 1000);
  return {
    name: parts[2] || 'Member',
    lat,
    lng,
    accuracyM: Number.isFinite(acc) ? acc : undefined,
    batteryPct: Number.isFinite(bat) ? bat : undefined,
    status,
    roomCode: parts[7] || undefined,
    ts: Number.isFinite(tsSec) && tsSec > 0 ? tsSec * 1000 : Date.now(),
    note: parts[9] || undefined,
  };
}

export function buildSmsSosUri(packet: string, phoneNumber?: string): string {
  const target = (phoneNumber || '').replace(/[^+\d]/g, '');
  return `sms:${target}?body=${encodeURIComponent(packet)}`;
}

// Offline Queue for Grid-Down Chat Recovery
export function getOfflineOutbox(): OfflineQueueItem[] {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    const list = raw ? (JSON.parse(raw) as OfflineQueueItem[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineItem(item: Omit<OfflineQueueItem, 'id' | 'createdAt'>): OfflineQueueItem {
  const entry: OfflineQueueItem = {
    ...item,
    id: `oq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: Date.now(),
  };
  const next = [...getOfflineOutbox(), entry].slice(-50);
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
  } catch {}
  return entry;
}

export function removeOfflineOutboxIds(ids: string[]): void {
  const set = new Set(ids);
  const next = getOfflineOutbox().filter((i) => !set.has(i.id));
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
  } catch {}
}

export async function getDeviceBatteryPct(): Promise<number | undefined> {
  try {
    const nav = navigator as any;
    if (typeof nav?.getBattery === 'function') {
      const bat = await nav.getBattery();
      if (typeof bat?.level === 'number') {
        return Math.round(bat.level * 100);
      }
    }
  } catch {}
  return undefined;
}

export function detectOnDeviceWebGpu(): boolean {
  try {
    return typeof navigator !== 'undefined' && 'gpu' in navigator && !!(navigator as any).gpu;
  } catch {
    return false;
  }
}

const RAG_STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'any', 'can', 'had',
  'her', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how',
  'its', 'may', 'new', 'now', 'old', 'see', 'way', 'who', 'did', 'let', 'put',
  'say', 'she', 'too', 'use', 'what', 'when', 'why', 'with', 'this', 'that',
  'from', 'they', 'will', 'have', 'been', 'more', 'will', 'about', 'into', 'than',
  'them', 'some', 'time', 'very', 'just', 'know', 'take', 'year', 'good', 'work',
  'make', 'look', 'want', 'give', 'there', 'their', 'which', 'would', 'could',
  'should', 'where', 'is', 'am', 'be', 'to', 'of', 'in', 'on', 'at', 'by', 'or',
  'as', 'if', 'tomorrow', 'today', 'yesterday',
]);

// Instant Deterministic Serverless Retrieval AI (Zero Internet / Zero Cloud Required)
export function queryAstraOffline(
  prompt: string,
  opts?: {
    myLat?: number;
    myLng?: number;
    batteryPct?: number;
    isOnline?: boolean;
    strictEmergencyMode?: boolean;
    familyNotes?: { id: string; title: string; body: string; updatedAt: number }[];
  }
): AstraResponse {
  const q = prompt.toLowerCase().trim();
  const tokens = q
    .split(/[^a-z0-9\u0c00-\u0c7f]+/)
    .filter((w) => w.length >= 2 && !RAG_STOPWORDS.has(w));
  const telemetryParts = [
    opts?.isOnline ? 'Network: Online' : 'Network: OFFLINE (Serverless)',
    opts?.myLat != null && opts?.myLng != null
      ? `GNSS Fix: ${opts.myLat.toFixed(4)}, ${opts.myLng.toFixed(4)}`
      : 'GNSS Fix: Pending/Not Locked',
    opts?.batteryPct != null ? `Battery: ${opts.batteryPct}%` : 'Battery: N/A',
  ];
  const runtimeTelemetry = telemetryParts.join(' • ');

  // 1. Search consent-saved family offline notes first (Local Private Knowledge)
  if (opts?.familyNotes && opts.familyNotes.length > 0 && tokens.length > 0) {
    const matchedNotes = opts.familyNotes
      .map((note) => {
        const hay = `${note.title} ${note.body}`.toLowerCase();
        const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 4 : 0), 0);
        return { note, score };
      })
      .filter((n) => n.score >= 4)
      .sort((a, b) => b.score - a.score);

    if (matchedNotes.length > 0 && matchedNotes[0].score >= 6) {
      const n = matchedNotes[0].note;
      return {
        title: `Family Offline Note: ${n.title}`,
        answer: n.body,
        matchedCategories: ['family_offline_note'],
        mode: 'OFFLINE_SERVERLESS_ENGINE',
        runtimeTelemetry,
        groundedMatch: true,
        citations: [
          {
            title: n.title,
            sourceOrg: 'Saved Family Emergency Pack (Device Local)',
            revisionDate: new Date(n.updatedAt).toISOString().slice(0, 10),
          },
        ],
      };
    }
  }

  // 2. Special live GNSS / nearest offline hub calculation intent
  if (/where am i|location|nearest|distance|compass|direction|city|rally|coordinates|gps|gnss|సమీప|లొకేషన్/.test(q)) {
    if (opts?.myLat != null && opts?.myLng != null) {
      const nearest = getAllOfflineTargets()
        .map((t) => ({
          ...t,
          km: haversineKm(opts.myLat!, opts.myLng!, t.lat, t.lng),
          bearing: calculateBearingDeg(opts.myLat!, opts.myLng!, t.lat, t.lng),
        }))
        .sort((a, b) => a.km - b.km)
        .slice(0, 4);

      const listLines = nearest.map(
        (n) =>
          `• ${n.name}: ${formatDistanceLabel(n.km)} ${bearingToCardinal(n.bearing)} (${Math.round(n.bearing)}°)`
      );
      return {
        title: 'Offline GNSS Navigation & Nearest Waypoints',
        answer: [
          `Your current satellite GNSS fix is ${opts.myLat.toFixed(5)}, ${opts.myLng.toFixed(5)}.`,
          'Nearest offline saved family pins / regional hubs:',
          ...listLines,
          'You can generate a compact <160-byte FP-SOS packet or QR above to relay this position via SMS/Satellite Messages.',
        ].join('\n'),
        answerTe: `మీ ప్రస్తుత GNSS శాటిలైట్ లొకేషన్: ${opts.myLat.toFixed(5)}, ${opts.myLng.toFixed(5)}. సమీప కేంద్రాలు పైన దిశతో చూపబడ్డాయి.`,
        matchedCategories: ['gnss_navigation'],
        mode: 'OFFLINE_SERVERLESS_ENGINE',
        runtimeTelemetry,
        groundedMatch: true,
        citations: [
          {
            title: 'Passive Device GNSS + Bundled Offline Coordinate Dataset',
            sourceOrg: 'FamilyPlayer Local Spatial Engine',
            revisionDate: '2026-12-19',
          },
        ],
      };
    }
    return {
      title: 'GNSS Satellite Lock Needed',
      answer:
        'Tap "Lock Satellite GNSS" first (even with Wi-Fi and mobile data turned off) outdoors near open sky so Astra can compute bearings to your saved family rally points and nearest city hubs.',
      answerTe: 'ఆఫ్‌లైన్‌లో దిశ తెలుసుకోవడానికి ముందుగా "Lock Satellite GNSS" బటన్ నొక్కండి.',
      matchedCategories: ['gnss_navigation'],
      mode: 'OFFLINE_SERVERLESS_ENGINE',
      runtimeTelemetry,
      groundedMatch: true,
      citations: [
        {
          title: 'GNSS Satellite Lock Guide',
          sourceOrg: 'FamilyPlayer Local Spatial Engine',
          revisionDate: '2026-12-19',
        },
      ],
    };
  }

  // 3. Special SOS helpline intent
  if (/sos|emergency|112|108|ambulance|police|fire|helpline|నంబర్|అత్యవసర/.test(q) && tokens.length <= 4) {
    return {
      title: 'Emergency Helplines & SOS Dispatch (Offline Reference)',
      answer: [
        ...INDIA_EMERGENCY_HELPLINES.map((h) => `• ${h.code} — ${h.labelEn} (${h.note})`),
        '',
        'If cell signal is completely absent, move outdoors and send your encoded FP-SOS packet via OS Messages (supports OS Satellite SOS on compatible hardware).',
      ].join('\n'),
      answerTe: INDIA_EMERGENCY_HELPLINES.map((h) => `• ${h.code} — ${h.labelTe}`).join('\n'),
      matchedCategories: ['emergency_helplines'],
      mode: 'OFFLINE_SERVERLESS_ENGINE',
      runtimeTelemetry,
      groundedMatch: true,
      citations: [
        {
          title: 'India ERSS / NDMA Public Helplines Directory',
          sourceOrg: 'Pack FP-KNOW-2026.12',
          revisionDate: '2026-12-19',
          staleWarning: 'Local district helplines can vary by state/disaster order; verify 112/108 when service returns.',
        },
      ],
    };
  }

  // 4. Score bundled knowledge entries deterministically
  const scored: { entry: OfflineKnowledgeEntry; score: number }[] = ASTRA_OFFLINE_KNOWLEDGE.map((entry) => {
    let score = 0;
    const hay = `${entry.titleEn} ${entry.keywords.join(' ')} ${entry.bodyEn}`.toLowerCase();
    for (const tok of tokens) {
      if (entry.keywords.some((k) => k.includes(tok) || tok.includes(k))) score += 5;
      else if (hay.includes(tok)) score += 2;
    }
    return { entry, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0 && (!opts?.strictEmergencyMode || scored[0].score >= 5)) {
    const top = scored[0].entry;
    const second = scored[1] && scored[1].score >= 5 ? scored[1].entry : null;
    const citations: AstraCitation[] = [
      {
        title: top.titleEn,
        sourceOrg: top.sourceOrg || top.verifiedNotice,
        revisionDate: top.revisionDate || '2026-12-19',
        staleWarning: top.staleWarning,
      },
      ...(second
        ? [
            {
              title: second.titleEn,
              sourceOrg: second.sourceOrg || second.verifiedNotice,
              revisionDate: second.revisionDate || '2026-12-19',
            },
          ]
        : []),
    ];
    return {
      title: top.titleEn,
      answer: [
        top.bodyEn,
        second ? `\nRelated (${second.titleEn}):\n${second.bodyEn}` : '',
        `\n[Verified Pack FP-KNOW-2026.12: ${top.verifiedNotice}]`,
      ]
        .filter(Boolean)
        .join('\n'),
      answerTe: top.bodyTe,
      matchedCategories: [top.category, ...(second ? [second.category] : [])],
      mode: 'OFFLINE_SERVERLESS_ENGINE',
      runtimeTelemetry,
      groundedMatch: true,
      citations,
    };
  }

  return {
    title: opts?.strictEmergencyMode
      ? 'Strict Emergency Mode — No Exact Verified Pack Match'
      : 'Astra Offline Knowledge & Survival Helper',
    answer: opts?.strictEmergencyMode
      ? [
          'In Strict Emergency Mode, Astra does not fabricate uncertain medical, rescue, legal, or live road-closure answers.',
          'Please check the verified Emergency Checklist tab, check saved Family Notes, or contact local emergency services (112 / 108) when any route opens.',
        ].join('\n')
      : [
          'No cloud LLM is active, so Astra answers strictly from your bundled FP-KNOW-2026.12 pack + saved Family Notes without guessing live internet facts.',
          'Try asking:',
          '• "First aid / bleeding / snakebite / burns"',
          '• "Boil water / homemade ORS"',
          '• "Power blackout / save battery"',
          '• "Flood / cyclone / earthquake safety"',
          '• "Where am I / nearest city / GPS compass"',
          '• "Emergency numbers 108 / 112" or "Telugu help phrases"',
        ].join('\n'),
    answerTe:
      'ఇంటర్నెట్ లేదు. ధృవీకరించిన ప్రథమ చికిత్స, త్రాగునీరు, ORS, బ్యాటరీ సేవింగ్, తుఫాను/వరద సూచనలు, లేదా సమీప GPS నగరాల గురించి అడగండి.',
    matchedCategories: ['offline_help'],
    mode: 'OFFLINE_SERVERLESS_ENGINE',
    runtimeTelemetry,
    groundedMatch: false,
    citations: [],
  };
}

// Manual Serverless WebRTC Peer Mesh (LAN / Hotspot / Direct QR or Copy-Paste SDP, Zero Signaling Server!)
const SDP_ICE_WAIT_MS = 3200;

async function waitForIceGathering(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === 'complete') return;
  await new Promise<void>((resolve) => {
    const timer = window.setTimeout(resolve, SDP_ICE_WAIT_MS);
    const onChange = () => {
      if (pc.iceGatheringState === 'complete') {
        window.clearTimeout(timer);
        pc.removeEventListener('icegatheringstatechange', onChange);
        resolve();
      }
    };
    pc.addEventListener('icegatheringstatechange', onChange);
  });
}

function encodeSignalBlob(obj: { type: string; sdp?: string }): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `FP1:${btoa(bin)}`;
}

export function decodeSignalBlob(raw: string): { type: RTCSdpType; sdp: string } | null {
  try {
    const trimmed = raw.trim();
    const b64 = trimmed.startsWith('FP1:') ? trimmed.slice(4) : trimmed;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (parsed && (parsed.type === 'offer' || parsed.type === 'answer') && typeof parsed.sdp === 'string') {
      return { type: parsed.type, sdp: parsed.sdp };
    }
    return null;
  } catch {
    return null;
  }
}

export async function createServerlessPeerOffer(
  onDataChannel: (dc: RTCDataChannel) => void
): Promise<{ pc: RTCPeerConnection; offerCode: string }> {
  // Empty iceServers forces pure LAN / host candidates with 0 external STUN dependency
  const pc = new RTCPeerConnection({ iceServers: [] });
  const dc = pc.createDataChannel('fp-astra-offline');
  onDataChannel(dc);
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await waitForIceGathering(pc);
  return {
    pc,
    offerCode: encodeSignalBlob({
      type: pc.localDescription?.type || 'offer',
      sdp: pc.localDescription?.sdp || '',
    }),
  };
}

export async function acceptServerlessPeerOffer(
  offerCode: string,
  onDataChannel: (dc: RTCDataChannel) => void
): Promise<{ pc: RTCPeerConnection; answerCode: string }> {
  const decoded = decodeSignalBlob(offerCode);
  if (!decoded || decoded.type !== 'offer') {
    throw new Error('Invalid Astra Offer code.');
  }
  const pc = new RTCPeerConnection({ iceServers: [] });
  pc.ondatachannel = (ev) => onDataChannel(ev.channel);
  await pc.setRemoteDescription(decoded);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  await waitForIceGathering(pc);
  return {
    pc,
    answerCode: encodeSignalBlob({
      type: pc.localDescription?.type || 'answer',
      sdp: pc.localDescription?.sdp || '',
    }),
  };
}

export async function completeServerlessPeerAnswer(
  pc: RTCPeerConnection,
  answerCode: string
): Promise<void> {
  const decoded = decodeSignalBlob(answerCode);
  if (!decoded || decoded.type !== 'answer') {
    throw new Error('Invalid Astra Answer code.');
  }
  await pc.setRemoteDescription(decoded);
}
