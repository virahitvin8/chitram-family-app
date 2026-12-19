import { useEffect, useMemo, useRef, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import QRCode from 'qrcode';
import {
  Satellite,
  Compass,
  Bot,
  WifiOff,
  Wifi,
  Send,
  Copy,
  Check,
  QrCode,
  Volume2,
  Plus,
  Trash2,
  PhoneCall,
  RefreshCw,
  Radio,
  ShieldAlert,
  Sparkles,
  Download,
  BatteryCharging,
  HeartPulse,
  Lock,
  HardDrive,
  FileDown,
} from 'lucide-react';
import WavePanel from '../../components/layout/WavePanel';
import { useAppStore } from '../../store/useAppStore';
import { requestOptInLocationPermission } from '../../services/nativeBridge';
import { INDIA_EMERGENCY_HELPLINES } from '../../data/offlineEmergencyDataset';
import {
  acceptServerlessPeerOffer,
  bearingToCardinal,
  buildSmsSosUri,
  calculateBearingDeg,
  completeServerlessPeerAnswer,
  createServerlessPeerOffer,
  decodeSosPacket,
  detectOnDeviceWebGpu,
  encodeSosPacket,
  formatDistanceLabel,
  getAllOfflineTargets,
  getDeviceBatteryPct,
  getLastGnssFix,
  getOfflineOutbox,
  haversineKm,
  queryAstraOffline,
  removeOfflineOutboxIds,
  removeOfflineWaypoint,
  saveLastGnssFix,
  upsertOfflineWaypoint,
  type AstraResponse,
  type OfflineWaypoint,
  type SosPacketPayload,
} from '../../services/astraOfflineService';
import {
  connectivityBroker,
  encodePortableTransferBundle,
  getFamilyNodeUrl,
  getSatelliteIpMode,
  importPortableTransferBundle,
  setFamilyNodeUrl,
  setSatelliteIpMode,
  type TransportStatus,
} from '../../connectivity/connectivityBroker';
import {
  exportEncryptedFamilyBackup,
  getEmergencyProfile,
  getInboxPackets,
  getOrCreateLocalDeviceId,
  getOutboxPackets,
  importEncryptedFamilyBackup,
  requestPersistentLocalStorage,
  saveEmergencyProfile,
  type CachedMapRegionMeta,
  type EmergencyProfileRecord,
  type FamilyPacketEnvelope,
} from '../../storage/familyLocalStore';
import {
  downloadHomeOfflineMapPack,
  listDownloadedMapRegions,
  removeDownloadedMapRegion,
} from '../../services/offlineMapPackService';
import { sendChatMessage } from '../../services/chatService';

type AstraSubTab = 'emergency' | 'radar' | 'assistant' | 'mesh' | 'transports';

const DEFAULT_CHECKLIST = [
  { id: 'c_water', label: 'Drinking water stored (3+ days supply)', checked: false },
  { id: 'c_power', label: 'Power banks / solar charger charged', checked: false },
  { id: 'c_maps', label: 'Home regional offline map pack downloaded', checked: false },
  { id: 'c_aid', label: 'First-aid kit & essential medicines packed', checked: false },
  { id: 'c_rally', label: 'Family agreed on primary & backup meeting points', checked: false },
];

export default function AstraOfflinePage() {
  const { userName, activeRoomCode, activeRoomId, lowPowerMode, setLowPowerMode } = useAppStore();
  const familyKey = activeRoomId || 'local_default';
  const [subTab, setSubTab] = useState<AstraSubTab>('emergency');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [batteryPct, setBatteryPct] = useState<number | undefined>();
  const [webGpuReady] = useState(detectOnDeviceWebGpu);

  // Emergency Profile & Preparedness Kit (IndexedDB)
  const [emergencyProfile, setEmergencyProfile] = useState<EmergencyProfileRecord>({
    id: familyKey,
    familyId: familyKey,
    memberName: userName || 'Member',
    bloodGroup: '',
    allergiesMedNotes: '',
    outOfAreaContact: '',
    emergencyContacts: [],
    meetingPoints: [],
    evacuationChecklist: DEFAULT_CHECKLIST,
    familyNotes: [],
    updatedAt: Date.now(),
  });
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [checkinBanner, setCheckinBanner] = useState('');
  const [backupPass, setBackupPass] = useState('');
  const [backupText, setBackupText] = useState('');
  const [backupFeedback, setBackupFeedback] = useState('');

  // GNSS Hardware Fix & Offline Map Packs state
  const [gnssFix, setGnssFix] = useState(getLastGnssFix);
  const [locating, setLocating] = useState(false);
  const [gnssError, setGnssError] = useState('');
  const [targets, setTargets] = useState<OfflineWaypoint[]>(getAllOfflineTargets);
  const [rallyName, setRallyName] = useState('');
  const [mapRegions, setMapRegions] = useState<CachedMapRegionMeta[]>([]);
  const [packProgress, setPackProgress] = useState('');
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // SOS Packet + QR + Import state
  const [sosStatus, setSosStatus] = useState<SosPacketPayload['status']>('SAFE');
  const [sosNote, setSosNote] = useState('');
  const [sosPhone, setSosPhone] = useState('');
  const [sosQrUrl, setSosQrUrl] = useState('');
  const [copiedPacket, setCopiedPacket] = useState(false);
  const [importPacketText, setImportPacketText] = useState('');
  const [importFeedback, setImportFeedback] = useState('');

  // Astra Offline Knowledge Helper state
  const [prompt, setPrompt] = useState('');
  const [strictEmergencyMode, setStrictEmergencyMode] = useState(true);
  const [astraHistory, setAstraHistory] = useState<{ q: string; a: AstraResponse }[]>(() => [
    { q: 'System readiness check', a: queryAstraOffline('satellite offline mesh') },
  ]);

  // Serverless LAN / Hotspot Peer Mesh state
  const [meshMessages, setMeshMessages] = useState<{ from: string; text: string; ts: number }[]>([]);
  const [meshOfferOut, setMeshOfferOut] = useState('');
  const [meshOfferQr, setMeshOfferQr] = useState('');
  const [meshRemoteOfferIn, setMeshRemoteOfferIn] = useState('');
  const [meshAnswerOut, setMeshAnswerOut] = useState('');
  const [meshRemoteAnswerIn, setMeshRemoteAnswerIn] = useState('');
  const [meshState, setMeshState] = useState<'idle' | 'awaiting_answer' | 'connected'>('idle');
  const [meshChatText, setMeshChatText] = useState('');
  const [meshError, setMeshError] = useState('');
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);

  // Multi-transport Broker, Packet Outbox, Storage Quota & Carry-Forward
  const [transports, setTransports] = useState<TransportStatus[]>([]);
  const [packetsOutbox, setPacketsOutbox] = useState<FamilyPacketEnvelope[]>([]);
  const [packetsInboxCount, setPacketsInboxCount] = useState(0);
  const [storageInfo, setStorageInfo] = useState({ persisted: false, usageBytes: 0, quotaBytes: 0 });
  const [satIpPref, setSatIpPref] = useState(getSatelliteIpMode);
  const [nodeUrlInput, setNodeUrlInput] = useState(getFamilyNodeUrl);
  const [carryBundleOut, setCarryBundleOut] = useState('');
  const [carryBundleIn, setCarryBundleIn] = useState('');
  const [carryStatus, setCarryStatus] = useState('');
  const [flushing, setFlushing] = useState(false);

  const refreshBrokerAndStores = async () => {
    const [tList, ob, ib, st, regions, ep] = await Promise.all([
      connectivityBroker.inspectAllTransports(),
      getOutboxPackets(),
      getInboxPackets(),
      requestPersistentLocalStorage(),
      listDownloadedMapRegions(),
      getEmergencyProfile(familyKey),
    ]);
    setTransports(tList);
    setPacketsOutbox(ob);
    setPacketsInboxCount(ib.length);
    setStorageInfo(st);
    setMapRegions(regions);
    if (ep) setEmergencyProfile(ep);
  };

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      refreshBrokerAndStores();
    };
    const onOffline = () => {
      setIsOnline(false);
      refreshBrokerAndStores();
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    getDeviceBatteryPct().then(setBatteryPct);
    refreshBrokerAndStores();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [familyKey]);

  const sosPacketString = useMemo(() => {
    const lat = gnssFix?.lat ?? 17.385;
    const lng = gnssFix?.lng ?? 78.4867;
    return encodeSosPacket({
      name: userName || 'Member',
      roomCode: activeRoomCode || '',
      lat,
      lng,
      accuracyM: gnssFix?.accuracyM,
      batteryPct,
      status: sosStatus,
      note: sosNote,
      ts: gnssFix?.ts || Date.now(),
    });
  }, [gnssFix, userName, activeRoomCode, batteryPct, sosStatus, sosNote]);

  useEffect(() => {
    QRCode.toDataURL(sosPacketString, {
      width: 210,
      margin: 1,
      color: { dark: '#052e16', light: '#f8fafc' },
    })
      .then(setSosQrUrl)
      .catch(() => setSosQrUrl(''));
  }, [sosPacketString]);

  const enrichedTargets = useMemo(() => {
    return targets
      .map((t) => {
        if (!gnssFix) return { ...t, km: Infinity, bearing: 0 };
        return {
          ...t,
          km: haversineKm(gnssFix.lat, gnssFix.lng, t.lat, t.lng),
          bearing: calculateBearingDeg(gnssFix.lat, gnssFix.lng, t.lat, t.lng),
        };
      })
      .sort((a, b) => a.km - b.km);
  }, [targets, gnssFix]);

  // Draw pure offline GNSS Polar Vector Radar canvas (0 tile server calls)
  useEffect(() => {
    const canvas = radarCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.min(cx, cy) - 22;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#071d12';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
    ctx.lineWidth = 1;
    [0.33, 0.66, 1].forEach((frac) => {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.beginPath();
    ctx.moveTo(cx, cy - maxR);
    ctx.lineTo(cx, cy + maxR);
    ctx.moveTo(cx - maxR, cy);
    ctx.lineTo(cx + maxR, cy);
    ctx.stroke();

    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, 14);
    ctx.fillText('S', cx, h - 6);
    ctx.fillText('W', 10, cy + 4);
    ctx.fillText('E', w - 10, cy + 4);

    ctx.beginPath();
    ctx.fillStyle = '#4ade80';
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    if (!gnssFix) return;
    const nearby = enrichedTargets.filter((t) => Number.isFinite(t.km)).slice(0, 8);
    const maxDistKm = Math.max(5, ...nearby.map((n) => Math.min(n.km, 250)));

    nearby.forEach((t, idx) => {
      const clampedKm = Math.min(t.km, maxDistKm);
      const r = (clampedKm / maxDistKm) * (maxR - 8);
      const rad = ((t.bearing - 90) * Math.PI) / 180;
      const px = cx + r * Math.cos(rad);
      const py = cy + r * Math.sin(rad);

      ctx.beginPath();
      ctx.fillStyle =
        t.source === 'sos_import'
          ? '#fb7185'
          : t.source === 'cached_family_pin' || t.source === 'user_saved'
            ? '#fbbf24'
            : '#38bdf8';
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();

      if (idx < 4) {
        ctx.fillStyle = '#f8fafc';
        ctx.font = '10px Inter, sans-serif';
        ctx.fillText(t.name.split('(')[0].trim().slice(0, 12), px, py - 8);
      }
    });
  }, [gnssFix, enrichedTargets, subTab]);

  const handleEmergencyCheckIn = async (status: 'SAFE' | 'NEED_HELP' | 'MEDICAL') => {
    setSosStatus(status);
    const locSuffix = gnssFix ? ` @ ${gnssFix.lat.toFixed(4)},${gnssFix.lng.toFixed(4)}` : '';
    const batSuffix = batteryPct != null ? ` (Bat ${batteryPct}%)` : '';
    const packetId = `em_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const res = await connectivityBroker.sendResilientPacket({
      packetId,
      familyId: familyKey,
      senderDeviceId: getOrCreateLocalDeviceId(),
      senderName: userName || 'Member',
      topic: 'emergency',
      priority: 0,
      body: `[${status}] ${userName || 'Member'}${locSuffix}${batSuffix}${sosNote ? ` — ${sosNote}` : ''}`,
    });
    setCheckinBanner(
      res.state === 'relayed' || res.state === 'delivered_device'
        ? `Emergency check-in (${status}) handed to ${res.usedTransport || 'transport'} (State: ${res.state}).`
        : `Check-in (${status}) saved durably on this device (State: ${res.state} — waiting for route).`
    );
    await refreshBrokerAndStores();
  };

  const handleSaveProfileField = async (patch: Partial<EmergencyProfileRecord>) => {
    const next: EmergencyProfileRecord = {
      ...emergencyProfile,
      ...patch,
      familyId: familyKey,
      id: familyKey,
      updatedAt: Date.now(),
    };
    setEmergencyProfile(next);
    await saveEmergencyProfile(next);
  };

  const handleAddFamilyNote = async () => {
    if (!noteTitle.trim() || !noteBody.trim()) return;
    const nextNotes = [
      {
        id: `fn_${Date.now()}`,
        title: noteTitle.trim(),
        body: noteBody.trim(),
        updatedAt: Date.now(),
      },
      ...emergencyProfile.familyNotes,
    ].slice(0, 30);
    await handleSaveProfileField({ familyNotes: nextNotes });
    setNoteTitle('');
    setNoteBody('');
  };

  const handleExportEncryptedBackup = async () => {
    setBackupFeedback('');
    try {
      const cipher = await exportEncryptedFamilyBackup(backupPass);
      setBackupText(cipher);
      setBackupFeedback('AES-256-GCM encrypted backup generated cleanly.');
    } catch (e) {
      setBackupFeedback(e instanceof Error ? e.message : 'Backup encryption failed.');
    }
  };

  const handleImportEncryptedBackup = async () => {
    setBackupFeedback('');
    try {
      const stats = await importEncryptedFamilyBackup(backupText, backupPass);
      await refreshBrokerAndStores();
      setBackupFeedback(
        `Restored ${stats.importedOutbox} outbox, ${stats.importedInbox} inbox, ${stats.importedProfiles} emergency profiles.`
      );
    } catch {
      setBackupFeedback('Invalid passphrase or corrupted encrypted backup payload.');
    }
  };

  const handleLockGnss = async () => {
    setGnssError('');
    setLocating(true);
    try {
      const ok = await requestOptInLocationPermission();
      if (!ok) {
        setGnssError('Location permission denied. Enable device GPS in settings.');
        return;
      }
      let lat: number;
      let lng: number;
      let accuracyM: number | undefined;
      let altitudeM: number | null | undefined;
      try {
        const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        accuracyM = Math.round(pos.coords.accuracy);
        altitudeM = pos.coords.altitude;
      } catch {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 15000,
          })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        accuracyM = Math.round(pos.coords.accuracy);
        altitudeM = pos.coords.altitude;
      }
      const next = { lat, lng, accuracyM, altitudeM, ts: Date.now() };
      saveLastGnssFix(next);
      setGnssFix(next);
    } catch (e) {
      setGnssError(
        e instanceof Error
          ? `${e.message} (Tip: step near window/outdoors for raw GNSS satellite fix.)`
          : 'Unable to lock GNSS satellite signal.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleDownloadOfflineMapPack = async () => {
    const center = gnssFix || { lat: 17.385, lng: 78.4867 };
    setPackProgress('Preparing offline tile pack (z10..z12)...');
    try {
      const meta = await downloadHomeOfflineMapPack({
        regionName: rallyName.trim() || `Home Pack (${center.lat.toFixed(2)}, ${center.lng.toFixed(2)})`,
        centerLat: center.lat,
        centerLng: center.lng,
        onProgress: (done, total) => setPackProgress(`Downloading offline map tiles ${done}/${total}...`),
      });
      setPackProgress(`Cached ${meta.tileCount} tiles (${Math.round(meta.bytes / 1024)} KB) for offline map view.`);
      await refreshBrokerAndStores();
    } catch (e) {
      setPackProgress(e instanceof Error ? e.message : 'Map download skipped while offline.');
    }
  };

  const handleSaveCurrentRally = () => {
    if (!gnssFix) {
      setGnssError('Lock satellite GNSS first before saving a rally point.');
      return;
    }
    const label = rallyName.trim() || `Rally Point (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
    upsertOfflineWaypoint({
      id: `rally_${Date.now()}`,
      name: label,
      lat: gnssFix.lat,
      lng: gnssFix.lng,
      accuracyM: gnssFix.accuracyM,
      source: 'user_saved',
      updatedAt: Date.now(),
    });
    setRallyName('');
    setTargets(getAllOfflineTargets());
  };

  const handleImportSos = () => {
    setImportFeedback('');
    const decoded = decodeSosPacket(importPacketText);
    if (!decoded) {
      setImportFeedback('Invalid FP-SOS packet. Paste text starting with FP-SOS|1|...');
      return;
    }
    upsertOfflineWaypoint({
      id: `sos_${decoded.name}_${decoded.ts}`,
      name: `${decoded.name} [${decoded.status}]`,
      lat: decoded.lat,
      lng: decoded.lng,
      accuracyM: decoded.accuracyM,
      source: 'sos_import',
      updatedAt: decoded.ts,
      note: decoded.note,
    });
    setTargets(getAllOfflineTargets());
    setImportPacketText('');
    setImportFeedback(
      `Plotted ${decoded.name} (${decoded.status}) at ${decoded.lat.toFixed(4)}, ${decoded.lng.toFixed(4)} on Offline Radar.`
    );
  };

  const handleAskAstra = (queryText?: string) => {
    const q = (queryText ?? prompt).trim();
    if (!q) return;
    const res = queryAstraOffline(q, {
      myLat: gnssFix?.lat,
      myLng: gnssFix?.lng,
      batteryPct,
      isOnline,
      strictEmergencyMode,
      familyNotes: emergencyProfile.familyNotes,
    });
    setAstraHistory((prev) => [{ q, a: res }, ...prev]);
    if (!queryText) setPrompt('');
  };

  const handleSpeakText = (text: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    }
  };

  const attachChannelHandlers = (dc: RTCDataChannel) => {
    dcRef.current = dc;
    dc.onopen = () => {
      setMeshState('connected');
      connectivityBroker.registerPeerHandler(async (pkt) => {
        if (dcRef.current?.readyState !== 'open') return false;
        dcRef.current.send(JSON.stringify(pkt));
        return true;
      });
      refreshBrokerAndStores();
      setMeshMessages((m) => [
        ...m,
        { from: 'Astra Mesh', text: 'Direct Serverless Peer Link Connected (No Backend Required).', ts: Date.now() },
      ]);
    };
    dc.onclose = () => {
      setMeshState('idle');
    };
    dc.onmessage = (ev) => {
      const raw = String(ev.data);
      setMeshMessages((m) => [...m, { from: 'Peer', text: raw, ts: Date.now() }]);
    };
  };

  const handleCreateMeshOffer = async () => {
    setMeshError('');
    try {
      pcRef.current?.close();
      const { pc, offerCode } = await createServerlessPeerOffer(attachChannelHandlers);
      pcRef.current = pc;
      setMeshOfferOut(offerCode);
      setMeshState('awaiting_answer');
      QRCode.toDataURL(offerCode, { width: 180, margin: 1 })
        .then(setMeshOfferQr)
        .catch(() => {});
    } catch (e) {
      setMeshError(e instanceof Error ? e.message : 'Unable to start P2P offer.');
    }
  };

  const handleAcceptMeshOffer = async () => {
    setMeshError('');
    try {
      pcRef.current?.close();
      const { pc, answerCode } = await acceptServerlessPeerOffer(
        meshRemoteOfferIn,
        attachChannelHandlers
      );
      pcRef.current = pc;
      setMeshAnswerOut(answerCode);
    } catch (e) {
      setMeshError(e instanceof Error ? e.message : 'Invalid peer Offer code.');
    }
  };

  const handleCompleteMeshAnswer = async () => {
    setMeshError('');
    try {
      if (!pcRef.current) throw new Error('Create an Offer first.');
      await completeServerlessPeerAnswer(pcRef.current, meshRemoteAnswerIn);
    } catch (e) {
      setMeshError(e instanceof Error ? e.message : 'Unable to bind Answer code.');
    }
  };

  const handleSendMeshText = (customMsg?: string) => {
    const body = (customMsg ?? meshChatText).trim();
    if (!body || !dcRef.current || dcRef.current.readyState !== 'open') return;
    const payload = `${userName || 'Member'}: ${body}`;
    dcRef.current.send(payload);
    setMeshMessages((m) => [...m, { from: 'You', text: body, ts: Date.now() }]);
    if (!customMsg) setMeshChatText('');
  };

  const handleFlushAllQueues = async () => {
    setFlushing(true);
    await connectivityBroker.flushQueuedPackets();
    const legacyOutbox = getOfflineOutbox();
    if (navigator.onLine && legacyOutbox.length > 0) {
      const syncedIds: string[] = [];
      for (const item of legacyOutbox) {
        try {
          await sendChatMessage({
            roomId: item.roomId || activeRoomId,
            channelId: item.channelId,
            senderName: userName || 'Member',
            message: item.body,
          });
          syncedIds.push(item.id);
        } catch {
          break;
        }
      }
      if (syncedIds.length > 0) removeOfflineOutboxIds(syncedIds);
    }
    await refreshBrokerAndStores();
    setFlushing(false);
  };

  return (
    <div className="space-y-5 pb-12">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5 text-white">
              <Satellite className="w-7 h-7 text-[#fbbf24]" />
              Astra Resilience Core — Emergency &amp; Offline Suite
            </h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              Local-first storage, GNSS radar, cached maps, grounded AI guides, encrypted carry-forward packets &amp; LAN peer links.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <span
              className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 ${
                isOnline ? 'bg-[#0c291b] text-[#4ade80]' : 'bg-[#78350f] text-[#fef08a]'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {isOnline ? 'IP Network Ready' : 'OFFLINE SERVERLESS CORE'}
            </span>
            {batteryPct != null && (
              <span className="px-3 py-1.5 rounded-full bg-[#0c291b] text-[#cbead5]">
                Battery {batteryPct}%
              </span>
            )}
            <button
              onClick={() => setLowPowerMode(!lowPowerMode)}
              className={`min-h-[34px] px-3 rounded-full flex items-center gap-1.5 ${
                lowPowerMode ? 'bg-[#fbbf24] text-[#052e16]' : 'bg-[#0c291b] text-[#86efac]'
              }`}
            >
              <BatteryCharging className="w-3.5 h-3.5" />
              {lowPowerMode ? 'Low-Power ON' : 'Low-Power OFF'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { id: 'emergency' as const, label: 'Emergency Kit', icon: HeartPulse },
            { id: 'radar' as const, label: 'GNSS & Map Packs', icon: Compass },
            { id: 'assistant' as const, label: 'Astra Offline AI', icon: Bot },
            { id: 'mesh' as const, label: 'LAN Peer Mesh', icon: Radio },
            { id: 'transports' as const, label: `Transports (${packetsOutbox.length})`, icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[48px] px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-2 ${
                  active
                    ? 'bg-[#22C55E] text-[#052e16] shadow-md'
                    : 'bg-[#0c291b] text-[#cbead5] border border-[#3f7e52]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </WavePanel>

      {/* TAB 1: EMERGENCY MODE & PREPAREDNESS KIT */}
      {subTab === 'emergency' && (
        <div className="space-y-5">
          <section className="rounded-2xl fp-glass-green p-5 space-y-4">
            <h2 className="text-lg font-extrabold text-white">One-Tap Family Status Check-In (Priority 0)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                onClick={() => handleEmergencyCheckIn('SAFE')}
                className="min-h-[60px] rounded-2xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm"
              >
                ✓ I AM SAFE
              </button>
              <button
                onClick={() => handleEmergencyCheckIn('NEED_HELP')}
                className="min-h-[60px] rounded-2xl fp-danger bg-[#e11d48] text-white font-extrabold text-sm"
              >
                ! NEED HELP (SOS)
              </button>
              <a
                href="tel:112"
                className="min-h-[60px] rounded-2xl bg-[#F59E0B] text-[#052e16] font-extrabold text-sm flex items-center justify-center gap-1.5"
              >
                <PhoneCall className="w-4 h-4" /> Call 112 ERSS
              </a>
              <a
                href="tel:108"
                className="min-h-[60px] rounded-2xl bg-[#3B82F6] text-white font-extrabold text-sm flex items-center justify-center gap-1.5"
              >
                <PhoneCall className="w-4 h-4" /> Call 108 Ambulance
              </a>
            </div>
            {checkinBanner && (
              <p className="rounded-xl bg-[#0c291b] border border-[#4ade80] px-4 py-2.5 text-xs font-bold text-[#86efac]">
                {checkinBanner}
              </p>
            )}
          </section>

          <div className="grid lg:grid-cols-2 gap-5">
            {/* Medical / Meeting / Evacuation Checklist */}
            <section className="rounded-2xl fp-glass-green p-5 space-y-4">
              <h2 className="text-base font-extrabold text-white">Pre-Outage Family Emergency Profile &amp; Checklist</h2>
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={emergencyProfile.bloodGroup || ''}
                  onChange={(e) => handleSaveProfileField({ bloodGroup: e.target.value })}
                  placeholder="Blood group (optional)"
                  className="min-h-[46px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
                />
                <input
                  type="text"
                  value={emergencyProfile.outOfAreaContact || ''}
                  onChange={(e) => handleSaveProfileField({ outOfAreaContact: e.target.value })}
                  placeholder="Out-of-area relative phone/name"
                  className="min-h-[46px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
                />
              </div>
              <textarea
                rows={2}
                value={emergencyProfile.allergiesMedNotes || ''}
                onChange={(e) => handleSaveProfileField({ allergiesMedNotes: e.target.value })}
                placeholder="Consent-saved allergies, critical medications, mobility or accessibility notes..."
                className="w-full p-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
              />
              <div className="space-y-1.5">
                {emergencyProfile.evacuationChecklist.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl bg-[#0c291b] border border-[#3f7e52]/60 px-3 py-2.5 text-xs text-[#f8fafc] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => {
                        const updated = emergencyProfile.evacuationChecklist.map((c) =>
                          c.id === item.id ? { ...c, checked: !c.checked } : c
                        );
                        handleSaveProfileField({ evacuationChecklist: updated });
                      }}
                      className="w-4 h-4 accent-[#22C55E]"
                    />
                    <span className={item.checked ? 'line-through text-[#86efac]' : ''}>{item.label}</span>
                  </label>
                ))}
              </div>
            </section>

            {/* Searchable Local Notes + AES-GCM Encrypted Backup */}
            <div className="space-y-5">
              <section className="rounded-2xl fp-glass-green p-5 space-y-3">
                <h2 className="text-base font-extrabold text-white">Offline Family Manuals &amp; Notes (Searchable by Astra)</h2>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Note title (e.g. Generator fuel / Borewell valve / Meeting School)"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
                />
                <textarea
                  rows={2}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Details kept locally on device for blackout lookup..."
                  className="w-full p-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
                />
                <button
                  onClick={handleAddFamilyNote}
                  className="min-h-[44px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold"
                >
                  Save to Local Store
                </button>
                {emergencyProfile.familyNotes.slice(0, 3).map((n) => (
                  <div key={n.id} className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-2.5 text-xs">
                    <p className="font-extrabold text-[#4ade80]">{n.title}</p>
                    <p className="text-[#cbead5] mt-0.5">{n.body}</p>
                  </div>
                ))}
              </section>

              <section className="rounded-2xl fp-glass-green p-5 space-y-3">
                <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#4ade80]" /> AES-256-GCM Encrypted Family Vault Backup
                </h2>
                <input
                  type="password"
                  value={backupPass}
                  onChange={(e) => setBackupPass(e.target.value)}
                  placeholder="Encryption passphrase (4+ chars)"
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleExportEncryptedBackup}
                    className="min-h-[44px] px-3 rounded-xl bg-[#3B82F6] text-white text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <FileDown className="w-4 h-4" /> Export Encrypted Snapshot
                  </button>
                  <button
                    onClick={handleImportEncryptedBackup}
                    className="min-h-[44px] px-3 rounded-xl bg-[#164730] text-white text-xs font-bold"
                  >
                    Restore Snapshot
                  </button>
                </div>
                {backupText && (
                  <textarea
                    value={backupText}
                    onChange={(e) => setBackupText(e.target.value)}
                    rows={3}
                    className="w-full p-2 rounded-lg bg-[#052e16] text-[10px] text-[#86efac] font-mono"
                  />
                )}
                {backupFeedback && <p className="text-xs text-[#4ade80] font-bold">{backupFeedback}</p>}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GNSS RADAR + OFFLINE MAP REGIONS + SOS PACKETS */}
      {subTab === 'radar' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <section className="rounded-2xl fp-glass-green p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <Satellite className="w-5 h-5 text-[#4ade80]" />
                Direct Satellite GNSS Radar &amp; Map Packs
              </h2>
              <button
                onClick={handleLockGnss}
                disabled={locating}
                className="min-h-[46px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs flex items-center gap-1.5"
              >
                <RefreshCw className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
                {locating ? 'Acquiring Satellites...' : 'Lock Satellite GNSS'}
              </button>
            </div>

            {gnssError && (
              <p className="rounded-xl bg-[#78350f]/50 border border-[#fbbf24] p-3 text-xs font-bold text-[#fef08a]">
                {gnssError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <canvas
                ref={radarCanvasRef}
                width={260}
                height={260}
                className="rounded-full border-2 border-[#4ade80] shadow-xl flex-shrink-0"
              />
              <div className="space-y-2 text-xs text-[#cbead5] w-full">
                {gnssFix ? (
                  <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3 space-y-1">
                    <p className="font-extrabold text-[#4ade80]">Passive GNSS Receiver Locked</p>
                    <p>Lat: <strong className="text-white">{gnssFix.lat.toFixed(5)}</strong></p>
                    <p>Lng: <strong className="text-white">{gnssFix.lng.toFixed(5)}</strong></p>
                    {gnssFix.accuracyM != null && <p>Accuracy: ±{gnssFix.accuracyM}m</p>}
                    <p className="text-[11px] text-[#86efac]">
                      Note: GPS calculates local position only; send an FP-SOS packet to transmit it.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3">
                    <p className="font-bold text-white">Waiting for GNSS Fix</p>
                    <p className="mt-1">Works outdoors even with SIM &amp; Wi-Fi completely turned off.</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rallyName}
                    onChange={(e) => setRallyName(e.target.value)}
                    placeholder="Region / rally label (e.g. Home)"
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
                  />
                  <button
                    onClick={handleSaveCurrentRally}
                    className="min-h-[44px] px-3 rounded-xl bg-[#3B82F6] text-white font-bold text-xs flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Pin
                  </button>
                </div>

                <button
                  onClick={handleDownloadOfflineMapPack}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-[#164730] border border-[#4ade80]/50 text-[#86efac] font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> Cache Offline Map Region (27 Tiles • ODbL)
                </button>
                {packProgress && <p className="text-[11px] text-[#fbbf24] font-bold">{packProgress}</p>}
              </div>
            </div>

            {mapRegions.length > 0 && (
              <div className="space-y-1.5 border-t border-[#3f7e52]/60 pt-3">
                <p className="text-xs font-extrabold text-[#4ade80]">Downloaded Offline Map Regions ({mapRegions.length})</p>
                {mapRegions.map((r) => (
                  <div key={r.id} className="rounded-xl bg-[#0c291b] border border-[#3f7e52] px-3 py-2 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-white">{r.name} ({r.tileCount} tiles)</p>
                      <p className="text-[10px] text-[#86efac]">{r.attribution}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await removeDownloadedMapRegion(r.id);
                        refreshBrokerAndStores();
                      }}
                      className="min-w-[36px] min-h-[36px] rounded-lg bg-[#164730] text-[#fb7185] flex items-center justify-center"
                      aria-label={`Delete ${r.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              <p className="text-xs font-extrabold text-[#86efac]">
                Offline Targets (Saved Pins, Cached Family Pins &amp; Regional Hubs)
              </p>
              {enrichedTargets.slice(0, 8).map((wp) => (
                <div
                  key={wp.id}
                  className="rounded-xl bg-[#0c291b] border border-[#3f7e52]/60 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{wp.name}</p>
                    <p className="text-[11px] text-[#cbead5]">
                      {gnssFix
                        ? `${formatDistanceLabel(wp.km)} • ${bearingToCardinal(wp.bearing)} (${Math.round(wp.bearing)}°)`
                        : `${wp.lat.toFixed(3)}, ${wp.lng.toFixed(3)}`}
                    </p>
                  </div>
                  {wp.source !== 'regional_hub' && (
                    <button
                      onClick={() => {
                        removeOfflineWaypoint(wp.id);
                        setTargets(getAllOfflineTargets());
                      }}
                      className="min-w-[40px] min-h-[40px] rounded-lg bg-[#164730] text-[#fb7185] flex items-center justify-center"
                      aria-label={`Remove ${wp.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl fp-glass-green p-5 space-y-4">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#fbbf24]" />
              Compact SOS Packet (QR + OS Satellite / 2G SMS Handoff)
            </h2>
            <p className="text-xs text-[#cbead5]">
              Generates a compact &lt;160-char packet for carrier SMS, handset OS Satellite Messages (where supported by carrier/device), or offline QR scan.
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              <select
                value={sosStatus}
                onChange={(e) => setSosStatus(e.target.value as SosPacketPayload['status'])}
                className="min-h-[46px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-white"
              >
                <option value="SAFE">SAFE (Check-in)</option>
                <option value="MOVING">MOVING (Heading to Rally)</option>
                <option value="NEED_HELP">NEED HELP (SOS)</option>
                <option value="MEDICAL">MEDICAL URGENT</option>
              </select>
              <input
                type="tel"
                value={sosPhone}
                onChange={(e) => setSosPhone(e.target.value)}
                placeholder="Family phone (optional)"
                className="min-h-[46px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
              />
            </div>

            <input
              type="text"
              maxLength={36}
              value={sosNote}
              onChange={(e) => setSosNote(e.target.value)}
              placeholder="Short note (max 36 chars, e.g. School roof, 3 people)"
              className="w-full min-h-[46px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
            />

            <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3 flex flex-col sm:flex-row items-center gap-4">
              {sosQrUrl && (
                <img
                  src={sosQrUrl}
                  alt="Offline FamilyPlayer SOS QR"
                  className="w-36 h-36 rounded-xl border border-[#4ade80] flex-shrink-0"
                />
              )}
              <div className="space-y-2 min-w-0 w-full">
                <code className="block break-all text-[11px] bg-[#052e16] text-[#86efac] p-2 rounded-lg border border-[#3f7e52]">
                  {sosPacketString}
                </code>
                <p className="text-[11px] text-[#cbead5]">Length: <strong>{sosPacketString.length}</strong> chars</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(sosPacketString);
                      setCopiedPacket(true);
                      window.setTimeout(() => setCopiedPacket(false), 1800);
                    }}
                    className="min-h-[44px] px-3 rounded-xl bg-[#164730] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    {copiedPacket ? <Check className="w-4 h-4 text-[#4ade80]" /> : <Copy className="w-4 h-4" />}
                    Copy
                  </button>
                  <a
                    href={buildSmsSosUri(sosPacketString, sosPhone)}
                    className="min-h-[44px] px-3 rounded-xl bg-[#F59E0B] text-[#052e16] text-xs font-extrabold flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" /> Send via SMS / OS Satellite
                  </a>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#3f7e52]/60">
              <label className="text-xs font-extrabold text-white block">Plot Received SOS Packet onto Radar</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={importPacketText}
                  onChange={(e) => setImportPacketText(e.target.value)}
                  placeholder="Paste FP-SOS|1|... packet received via SMS/QR"
                  className="flex-1 min-h-[46px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
                />
                <button
                  onClick={handleImportSos}
                  className="min-h-[46px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold"
                >
                  Plot Pin
                </button>
              </div>
              {importFeedback && <p className="text-xs text-[#4ade80] font-bold">{importFeedback}</p>}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: GROUNDED ASTRA OFFLINE AI */}
      {subTab === 'assistant' && (
        <section className="rounded-2xl fp-glass-green p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#4ade80]" />
                Astra Local AI &amp; Source-Grounded Knowledge (Pack FP-KNOW-2026.12)
              </h2>
              <p className="text-xs text-[#cbead5]">
                Searches local verified survival packs + your saved Family Notes with zero cloud LLM calls ({webGpuReady ? 'WebGPU capable' : 'CPU RAG engine'}).
              </p>
            </div>
            <label className="flex items-center gap-2 rounded-xl bg-[#0c291b] border border-[#3f7e52] px-3 py-2 text-xs font-bold text-[#86efac] cursor-pointer">
              <input
                type="checkbox"
                checked={strictEmergencyMode}
                onChange={(e) => setStrictEmergencyMode(e.target.checked)}
                className="accent-[#22C55E]"
              />
              Strict Emergency Grounding
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              'First aid bleeding & snakebite',
              'Boil water & ORS recipe',
              'Power blackout save battery',
              'Cyclone flood earthquake rules',
              'Where am I nearest city compass',
              'Telugu help phrases',
              'Emergency 108 112 numbers',
            ].map((chip) => (
              <button
                key={chip}
                onClick={() => handleAskAstra(chip)}
                className="min-h-[42px] px-3 py-1.5 rounded-full bg-[#0c291b] border border-[#3f7e52] hover:border-[#4ade80] text-xs font-bold text-[#86efac]"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskAstra();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask Astra offline (also searches your Family Notes)..."
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-sm text-white"
            />
            <button
              type="submit"
              className="min-h-[48px] px-5 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" /> Ask
            </button>
          </form>

          <div className="space-y-3">
            {astraHistory.map((item, idx) => (
              <div key={idx} className="rounded-2xl bg-[#0c291b] border border-[#3f7e52] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#fbbf24]">Q: {item.q}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#164730] text-[#86efac]">
                    {item.a.mode}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-white">{item.a.title}</h3>
                <p className="text-xs text-[#f8fafc] whitespace-pre-line leading-relaxed">{item.a.answer}</p>
                {item.a.answerTe && (
                  <p className="text-xs text-[#cbead5] whitespace-pre-line fp-telugu-text border-t border-[#3f7e52]/50 pt-2">
                    {item.a.answerTe}
                  </p>
                )}
                {item.a.citations.length > 0 && (
                  <div className="rounded-lg bg-[#052e16] p-2.5 text-[10px] text-[#86efac] space-y-1">
                    {item.a.citations.map((c, ci) => (
                      <div key={ci}>
                        <strong>Why / Source:</strong> {c.title} • {c.sourceOrg} (Rev {c.revisionDate})
                        {c.staleWarning && <p className="text-[#fbbf24]">Caution: {c.staleWarning}</p>}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-[#86efac]">{item.a.runtimeTelemetry}</span>
                  <button
                    onClick={() => handleSpeakText(item.a.answer)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#164730] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Read Aloud
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: SERVERLESS LAN / HOTSPOT WEBRTC PEER MESH */}
      {subTab === 'mesh' && (
        <section className="rounded-2xl fp-glass-green p-5 space-y-4">
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-[#38bdf8]" />
            Serverless LAN / Hotspot WebRTC Peer Chat (Zero Server Required)
          </h2>
          <p className="text-xs text-[#cbead5]">
            Even if cloud and internet are 100% down, connect two devices over the same Wi-Fi router or phone hotspot using direct manual Offer/Answer codes.
          </p>
          {meshError && (
            <p className="rounded-xl bg-[#78350f]/50 border border-[#fbbf24] p-3 text-xs text-[#fef08a] font-bold">
              {meshError}
            </p>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-4 space-y-3">
              <p className="text-xs font-extrabold text-[#4ade80]">Device A (Host)</p>
              <button
                onClick={handleCreateMeshOffer}
                className="min-h-[46px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs"
              >
                1. Create Offline Offer Code
              </button>
              {meshOfferOut && (
                <div className="space-y-2">
                  {meshOfferQr && <img src={meshOfferQr} alt="Peer Offer QR" className="w-36 h-36 rounded-lg" />}
                  <textarea readOnly value={meshOfferOut} rows={3} className="w-full p-2 rounded-lg bg-[#052e16] text-[10px] text-[#86efac] font-mono" />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={meshRemoteAnswerIn}
                      onChange={(e) => setMeshRemoteAnswerIn(e.target.value)}
                      placeholder="3. Paste Answer Code"
                      className="flex-1 min-h-[44px] px-3 rounded-lg bg-[#052e16] border border-[#3f7e52] text-xs text-white"
                    />
                    <button onClick={handleCompleteMeshAnswer} className="min-h-[44px] px-3 rounded-lg bg-[#3B82F6] text-white text-xs font-bold">
                      Bind
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-4 space-y-3">
              <p className="text-xs font-extrabold text-[#38bdf8]">Device B (Joiner)</p>
              <input
                type="text"
                value={meshRemoteOfferIn}
                onChange={(e) => setMeshRemoteOfferIn(e.target.value)}
                placeholder="2. Paste Offer Code (FP1:...)"
                className="w-full min-h-[44px] px-3 rounded-lg bg-[#052e16] border border-[#3f7e52] text-xs text-white"
              />
              <button onClick={handleAcceptMeshOffer} className="min-h-[46px] px-4 rounded-xl bg-[#3B82F6] text-white font-extrabold text-xs">
                Generate Answer Code
              </button>
              {meshAnswerOut && <textarea readOnly value={meshAnswerOut} rows={3} className="w-full p-2 rounded-lg bg-[#052e16] text-[10px] text-[#38bdf8] font-mono" />}
            </div>
          </div>

          <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white">
                Peer Status: <span className="text-[#4ade80]">{meshState.toUpperCase()}</span>
              </span>
              {meshState === 'connected' && gnssFix && (
                <button
                  onClick={() => handleSendMeshText(`SOS PIN: ${sosPacketString}`)}
                  className="min-h-[40px] px-3 rounded-lg bg-[#F59E0B] text-[#052e16] font-extrabold text-xs"
                >
                  Send GNSS Pin P2P
                </button>
              )}
            </div>
            <div className="max-h-40 overflow-y-auto space-y-1.5 text-xs">
              {meshMessages.map((m, i) => (
                <div key={i} className="rounded-lg bg-[#052e16] px-3 py-1.5 text-[#cbead5]">
                  <strong className="text-[#4ade80]">{m.from}: </strong>
                  <span className="break-all">{m.text}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={meshChatText}
                onChange={(e) => setMeshChatText(e.target.value)}
                disabled={meshState !== 'connected'}
                placeholder={meshState === 'connected' ? 'Message peer over local LAN/Hotspot...' : 'Connect peers above first'}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#052e16] border border-[#3f7e52] text-xs text-white disabled:opacity-50"
              />
              <button
                disabled={meshState !== 'connected'}
                onClick={() => handleSendMeshText()}
                className="min-h-[44px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: MULTI-TRANSPORT BROKER MATRIX, PACKET OUTBOX & CARRY-FORWARD */}
      {subTab === 'transports' && (
        <div className="space-y-5">
          {/* Capability Matrix */}
          <section className="rounded-2xl fp-glass-green p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-white">
                Multi-Transport Capability Matrix (Truthful Hardware State)
              </h2>
              <button
                onClick={refreshBrokerAndStores}
                className="min-h-[40px] px-3 rounded-xl bg-[#164730] text-[#86efac] text-xs font-bold flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Re-probe Radios
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <label className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3 flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-bold text-white">Satellite Terminal IP Mode (Low-Bandwidth)</span>
                <input
                  type="checkbox"
                  checked={satIpPref}
                  onChange={(e) => {
                    setSatelliteIpMode(e.target.checked);
                    setSatIpPref(e.target.checked);
                    refreshBrokerAndStores();
                  }}
                  className="accent-[#22C55E]"
                />
              </label>

              <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-2.5 flex items-center gap-2">
                <input
                  type="url"
                  value={nodeUrlInput}
                  onChange={(e) => setNodeUrlInput(e.target.value)}
                  placeholder="Optional FamilyNode URL (http://192.168.1.50:8787)"
                  className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                />
                <button
                  onClick={() => {
                    setFamilyNodeUrl(nodeUrlInput);
                    refreshBrokerAndStores();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#22C55E] text-[#052e16] font-extrabold text-[11px]"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              {transports.map((t) => (
                <div key={t.kind} className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-white">{t.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        t.available ? 'bg-[#164730] text-[#4ade80]' : 'bg-[#78350f]/60 text-[#fde047]'
                      }`}
                    >
                      {t.available ? 'AVAILABLE' : 'UNAVAILABLE'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#cbead5]">
                    BW: {t.estimatedBandwidthClass} • Caps: {t.capabilities.join(', ') || 'none'}
                  </p>
                  {t.reasonUnavailable && <p className="text-[10px] text-[#86efac]">{t.reasonUnavailable}</p>}
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3 text-xs flex flex-wrap items-center justify-between gap-2 text-[#cbead5]">
              <span className="flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#4ade80]" />
                IndexedDB Local Store: <strong>{storageInfo.persisted ? 'Persistent Granted' : 'Best Effort'}</strong> • Inbox Received: <strong>{packetsInboxCount}</strong>
              </span>
              {storageInfo.quotaBytes > 0 && (
                <span>
                  Used {(storageInfo.usageBytes / 1024 / 1024).toFixed(1)} MB / {(storageInfo.quotaBytes / 1024 / 1024).toFixed(0)} MB
                </span>
              )}
            </div>
          </section>

          {/* Truthful Packet Outbox & Physical Store-Carry-Forward */}
          <div className="grid md:grid-cols-2 gap-5">
            <section className="rounded-2xl fp-glass-green p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-white">Transactional Outbox ({packetsOutbox.length})</h2>
                <button
                  onClick={handleFlushAllQueues}
                  disabled={flushing}
                  className="min-h-[42px] px-3 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold disabled:opacity-50"
                >
                  {flushing ? 'Retrying...' : 'Retry All Queues'}
                </button>
              </div>
              {packetsOutbox.length === 0 ? (
                <p className="text-xs text-[#cbead5]">No pending resilient packets. Priority-0 SOS checks &amp; offline chats queue durably here.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {packetsOutbox.map((pkt) => (
                    <div key={pkt.packetId} className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[#fbbf24]">P{pkt.priority} • {pkt.topic}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#164730] text-[#4ade80] text-[10px] font-extrabold uppercase">
                          {pkt.state.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-white">{pkt.body}</p>
                      <p className="text-[10px] text-[#86efac]">
                        {pkt.relayedBy ? `Via ${pkt.relayedBy} • ` : ''}{new Date(pkt.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl fp-glass-green p-5 space-y-3">
              <h2 className="text-base font-extrabold text-white">Store-Carry-Forward Relay (FP-CARRY1:)</h2>
              <p className="text-xs text-[#cbead5]">
                Export queued packets as an integrity-hashed bundle for USB/Nearby Share/courier carry, or import carried packets from another family device.
              </p>
              <button
                onClick={() => {
                  const bundle = encodePortableTransferBundle(packetsOutbox);
                  setCarryBundleOut(bundle);
                  navigator.clipboard?.writeText(bundle);
                  setCarryStatus(`Exported ${packetsOutbox.length} packets into FP-CARRY1 bundle.`);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#3B82F6] text-white text-xs font-extrabold"
              >
                Export Carry Bundle ({packetsOutbox.length} pkts)
              </button>
              {carryBundleOut && (
                <textarea readOnly value={carryBundleOut} rows={2} className="w-full p-2 rounded-lg bg-[#052e16] text-[10px] text-[#86efac] font-mono" />
              )}
              <textarea
                rows={2}
                value={carryBundleIn}
                onChange={(e) => setCarryBundleIn(e.target.value)}
                placeholder="Paste FP-CARRY1:... bundle to ingest carried family messages"
                className="w-full p-2 rounded-lg bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
              />
              <button
                onClick={async () => {
                  try {
                    const res = await importPortableTransferBundle(carryBundleIn, familyKey);
                    setCarryStatus(`Imported ${res.imported}, duplicates ignored ${res.duplicates}, rejected ${res.rejected}.`);
                    setCarryBundleIn('');
                    refreshBrokerAndStores();
                  } catch {
                    setCarryStatus('Invalid or corrupted FP-CARRY1 carry bundle.');
                  }
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold"
              >
                Verify &amp; Ingest Carried Bundle
              </button>
              {carryStatus && <p className="text-xs font-bold text-[#4ade80]">{carryStatus}</p>}
            </section>
          </div>

          <section className="rounded-2xl fp-glass-green p-5 space-y-3">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <PhoneCall className="w-5 h-5 text-[#fbbf24]" /> Emergency Numbers (India)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {INDIA_EMERGENCY_HELPLINES.map((h) => (
                <a key={h.code} href={`tel:${h.code}`} className="rounded-xl bg-[#0c291b] border border-[#3f7e52] hover:border-[#4ade80] p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-white truncate">{h.labelEn}</p>
                    <p className="text-[10px] text-[#cbead5] fp-telugu-text truncate">{h.labelTe}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#22C55E] text-[#052e16] font-black text-sm">{h.code}</span>
                </a>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
