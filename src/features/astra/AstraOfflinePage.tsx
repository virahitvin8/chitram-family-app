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
  type OfflineQueueItem,
  type OfflineWaypoint,
  type SosPacketPayload,
} from '../../services/astraOfflineService';
import { sendChatMessage } from '../../services/chatService';

type AstraSubTab = 'radar' | 'assistant' | 'mesh' | 'queue';

export default function AstraOfflinePage() {
  const { userName, activeRoomCode, activeRoomId } = useAppStore();
  const [subTab, setSubTab] = useState<AstraSubTab>('radar');
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [batteryPct, setBatteryPct] = useState<number | undefined>();
  const [webGpuReady] = useState(detectOnDeviceWebGpu);

  // GNSS Hardware Fix state
  const [gnssFix, setGnssFix] = useState(getLastGnssFix);
  const [locating, setLocating] = useState(false);
  const [gnssError, setGnssError] = useState('');
  const [targets, setTargets] = useState<OfflineWaypoint[]>(getAllOfflineTargets);
  const [rallyName, setRallyName] = useState('');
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
  const [astraHistory, setAstraHistory] = useState<{ q: string; a: AstraResponse }[]>(() => [
    {
      q: 'System check',
      a: queryAstraOffline('satellite offline mesh'),
    },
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

  // Outbox Queue state
  const [outbox, setOutbox] = useState<OfflineQueueItem[]>(getOfflineOutbox);
  const [flushing, setFlushing] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    getDeviceBatteryPct().then(setBatteryPct);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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

    // Concentric range rings
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
    ctx.lineWidth = 1;
    [0.33, 0.66, 1].forEach((frac) => {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshairs N/E/S/W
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

    // Self GNSS dot at center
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
          ? `${e.message} (Tip: move outdoors under open sky for raw GNSS satellite lock.)`
          : 'Unable to lock GNSS satellite signal.'
      );
    } finally {
      setLocating(false);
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
      setMeshMessages((m) => [
        ...m,
        { from: 'Astra Mesh', text: 'Direct Serverless Peer Link Connected (No Internet Server Required).', ts: Date.now() },
      ]);
    };
    dc.onclose = () => {
      setMeshState('idle');
    };
    dc.onmessage = (ev) => {
      setMeshMessages((m) => [...m, { from: 'Peer', text: String(ev.data), ts: Date.now() }]);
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

  const handleFlushOutbox = async () => {
    if (!navigator.onLine || outbox.length === 0) return;
    setFlushing(true);
    const syncedIds: string[] = [];
    for (const item of outbox) {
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
    setOutbox(getOfflineOutbox());
    setFlushing(false);
  };

  return (
    <div className="space-y-5 pb-10">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5 text-white">
              <Satellite className="w-7 h-7 text-[#fbbf24]" />
              Astra Offline Resilience & GNSS Suite
            </h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              Zero-server survival tools: hardware GNSS satellite compass, offline knowledge AI, compact SMS/Satellite SOS &amp; LAN peer mesh.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <span
              className={`px-3 py-1.5 rounded-full flex items-center gap-1.5 ${
                isOnline ? 'bg-[#0c291b] text-[#4ade80]' : 'bg-[#78350f] text-[#fef08a]'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {isOnline ? 'Network Ready' : 'GRID OFFLINE MODE'}
            </span>
            {batteryPct != null && (
              <span className="px-3 py-1.5 rounded-full bg-[#0c291b] text-[#cbead5]">
                Battery {batteryPct}%
              </span>
            )}
            <span className="px-3 py-1.5 rounded-full bg-[#0c291b] text-[#86efac]">
              {webGpuReady ? 'WebGPU Capable' : 'Instant CPU Engine'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {[
            { id: 'radar' as const, label: 'GNSS Satellite Radar', icon: Compass },
            { id: 'assistant' as const, label: 'Astra Offline AI', icon: Bot },
            { id: 'mesh' as const, label: 'Serverless LAN Peer', icon: Radio },
            { id: 'queue' as const, label: `Outbox & SOS (${outbox.length})`, icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[48px] px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 ${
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

      {subTab === 'radar' && (
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Vector GNSS Polar Radar + Hardware Satellite Lock */}
          <section className="rounded-2xl fp-glass-green p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <Satellite className="w-5 h-5 text-[#4ade80]" />
                Direct Satellite GNSS Radar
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
                    <p className="font-extrabold text-[#4ade80]">GNSS Satellite Lock Active</p>
                    <p>Lat: <strong className="text-white">{gnssFix.lat.toFixed(5)}</strong></p>
                    <p>Lng: <strong className="text-white">{gnssFix.lng.toFixed(5)}</strong></p>
                    {gnssFix.accuracyM != null && <p>Accuracy: ±{gnssFix.accuracyM}m</p>}
                    <p className="text-[11px] text-[#86efac]">
                      Updated {new Date(gnssFix.ts).toLocaleTimeString()}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3">
                    <p className="font-bold text-white">Waiting for GNSS Fix</p>
                    <p className="mt-1">Works even in Airplane Mode outdoors — GPS/GLONASS/Galileo/NavIC require 0 SIM or Wi-Fi.</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={rallyName}
                    onChange={(e) => setRallyName(e.target.value)}
                    placeholder="Save spot (e.g. Home / Shelter)"
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white"
                  />
                  <button
                    onClick={handleSaveCurrentRally}
                    className="min-h-[44px] px-3 rounded-xl bg-[#3B82F6] text-white font-bold text-xs flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" /> Pin
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              <p className="text-xs font-extrabold text-[#86efac]">
                Offline Rally Points, Cached Family Pins &amp; Regional Hubs (Zero Tiles Needed)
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

          {/* Compact <160-byte Satellite/SMS SOS + QR Decoder */}
          <section className="rounded-2xl fp-glass-green p-5 space-y-4">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#fbbf24]" />
              Compact SOS Packet (QR + Satellite/2G SMS Relay)
            </h2>
            <p className="text-xs text-[#cbead5]">
              Generates a compact &lt;160-char coordinate packet for weak 2G SMS, phone OS Satellite Messages, or offline phone-to-phone QR scanning.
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
                <p className="text-[11px] text-[#cbead5]">
                  Length: <strong>{sosPacketString.length}</strong> chars
                </p>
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
              <label className="text-xs font-extrabold text-white block">
                Import Received Family SOS Packet onto Radar
              </label>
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

      {subTab === 'assistant' && (
        <section className="rounded-2xl fp-glass-green p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#4ade80]" />
                Astra Serverless Offline AI Helper
              </h2>
              <p className="text-xs text-[#cbead5]">
                Runs 100% on-device with zero internet, using bundled first-aid, disaster, power survival, Telugu phrasebook &amp; live GNSS telemetry.
              </p>
            </div>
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
              placeholder="Ask Astra offline (e.g. burn care, flood steps, ORS, GPS compass)..."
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

      {subTab === 'mesh' && (
        <section className="rounded-2xl fp-glass-green p-5 space-y-4">
          <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-[#38bdf8]" />
            Serverless LAN / Hotspot WebRTC Peer Chat (Zero Server Required)
          </h2>
          <p className="text-xs text-[#cbead5]">
            Even if internet and Supabase are 100% down, connect two devices on the same home Wi-Fi router or offline mobile hotspot using manual Offer/Answer codes.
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
                  <textarea
                    readOnly
                    value={meshOfferOut}
                    rows={3}
                    className="w-full p-2 rounded-lg bg-[#052e16] text-[10px] text-[#86efac] font-mono"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={meshRemoteAnswerIn}
                      onChange={(e) => setMeshRemoteAnswerIn(e.target.value)}
                      placeholder="3. Paste Answer Code from Peer"
                      className="flex-1 min-h-[44px] px-3 rounded-lg bg-[#052e16] border border-[#3f7e52] text-xs text-white"
                    />
                    <button
                      onClick={handleCompleteMeshAnswer}
                      className="min-h-[44px] px-3 rounded-lg bg-[#3B82F6] text-white text-xs font-bold"
                    >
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
              <button
                onClick={handleAcceptMeshOffer}
                className="min-h-[46px] px-4 rounded-xl bg-[#3B82F6] text-white font-extrabold text-xs"
              >
                Generate Answer Code
              </button>
              {meshAnswerOut && (
                <textarea
                  readOnly
                  value={meshAnswerOut}
                  rows={3}
                  className="w-full p-2 rounded-lg bg-[#052e16] text-[10px] text-[#38bdf8] font-mono"
                />
              )}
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

      {subTab === 'queue' && (
        <div className="grid md:grid-cols-2 gap-5">
          <section className="rounded-2xl fp-glass-green p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-white">Queued Offline Messages</h2>
              <button
                onClick={handleFlushOutbox}
                disabled={!isOnline || outbox.length === 0 || flushing}
                className="min-h-[42px] px-3 rounded-xl bg-[#22C55E] text-[#052e16] text-xs font-extrabold disabled:opacity-50"
              >
                {flushing ? 'Syncing...' : 'Sync Now'}
              </button>
            </div>
            {outbox.length === 0 ? (
              <p className="text-xs text-[#cbead5]">
                No unsent offline messages queued. When offline in Family Chat, messages queue here safely until network returns.
              </p>
            ) : (
              <div className="space-y-2">
                {outbox.map((item) => (
                  <div key={item.id} className="rounded-xl bg-[#0c291b] border border-[#3f7e52] p-3 text-xs">
                    <p className="text-white font-bold">{item.body}</p>
                    <p className="text-[10px] text-[#86efac] mt-1">
                      Queued {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl fp-glass-green p-5 space-y-3">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <PhoneCall className="w-5 h-5 text-[#fbbf24]" />
              National Emergency Numbers (India)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {INDIA_EMERGENCY_HELPLINES.map((h) => (
                <a
                  key={h.code}
                  href={`tel:${h.code}`}
                  className="rounded-xl bg-[#0c291b] border border-[#3f7e52] hover:border-[#4ade80] p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-white truncate">{h.labelEn}</p>
                    <p className="text-[10px] text-[#cbead5] fp-telugu-text truncate">{h.labelTe}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#22C55E] text-[#052e16] font-black text-sm flex-shrink-0">
                    {h.code}
                  </span>
                </a>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
