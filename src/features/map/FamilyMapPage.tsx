import { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Geolocation } from '@capacitor/geolocation';
import { Compass, Users, RefreshCw, Phone, Video, ShieldAlert, PauseCircle, Navigation } from 'lucide-react';
import { ensureAnonymousAuth, supabase } from '../../lib/supabase';
import { useAppStore } from '../../store/useAppStore';
import { useCallStore } from '../../services/callStore';
import { openExternalHttpUrl, requestOptInLocationPermission } from '../../services/nativeBridge';
import { upsertOfflineWaypoint } from '../../services/astraOfflineService';
import { createOfflineResilientTileLayer } from '../../services/offlineMapPackService';
import WavePanel from '../../components/layout/WavePanel';

interface FamilyPin {
  userId: string;
  name: string;
  lat: number;
  lng: number;
  accuracyM?: number;
  avatarEmoji?: string;
  avatarUrl?: string;
  sharingUntil: number;
  updatedAt: number;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function roundApproxCoord(val: number): number {
  return Math.round(val * 100) / 100; // ~1.1km precision option
}

export default function FamilyMapPage() {
  const { userName, userId, userAvatarEmoji, userAvatarUrl, activeRoomId, activeRoomName, setActiveTab } =
    useAppStore();
  const { initiateCall } = useCallStore();

  const [pins, setPins] = useState<FamilyPin[]>([]);
  const [locating, setLocating] = useState(false);
  const [sharingActive, setSharingActive] = useState(false);
  const [shareMinutes, setShareMinutes] = useState<15 | 60>(30 as any);
  const [preciseMode, setPreciseMode] = useState(true);
  const [status, setStatus] = useState('');

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      worldCopyJump: true,
    }).setView([18.5, 79.0], 5);

    createOfflineResilientTileLayer(L).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    const timer = window.setTimeout(() => map.invalidateSize(), 200);
    // Auto-detect current device location once on opening Connect Me so user's named emoji pin appears immediately
    let mounted = true;
    (async () => {
      try {
        const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 7000 }).catch(
          () =>
            new Promise<GeolocationPosition>((resolve, reject) =>
              navigator.geolocation?.getCurrentPosition(resolve, reject, { timeout: 7000 })
            )
        );
        if (!mounted || !pos?.coords) return;
        const { latitude, longitude, accuracy } = pos.coords;
        mapRef.current?.flyTo([latitude, longitude], 12);
        const selfId = userId || 'local-self';
        setPins((prev) => {
          const others = prev.filter((p) => p.userId !== selfId);
          return [
            {
              userId: selfId,
              name: userName || 'Akshit',
              lat: latitude,
              lng: longitude,
              accuracyM: Math.round(accuracy || 50),
              avatarEmoji: userAvatarEmoji || '🦚',
              avatarUrl: userAvatarUrl || undefined,
              sharingUntil: Date.now() + 30 * 60_000,
              updatedAt: Date.now(),
            },
            ...others,
          ];
        });
      } catch {}
    })();

    return () => {
      mounted = false;
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  const loadRoomLocations = async () => {
    if (!activeRoomId || activeRoomId.startsWith('local_')) {
      setPins([]);
      return;
    }
    try {
      const uid = await ensureAnonymousAuth();
      if (!uid) return;
      const nowIso = new Date().toISOString();
      const { data, error } = await supabase
        .from('family_locations')
        .select('*')
        .eq('room_id', activeRoomId)
        .eq('sharing_enabled', true)
        .gt('sharing_until', nowIso);

      if (!error && Array.isArray(data)) {
        const mapped: FamilyPin[] = data.map((r: any) => ({
          userId: String(r.user_id),
          name: String(r.display_name || 'Member'),
          lat: Number(r.lat),
          lng: Number(r.lng),
          accuracyM: r.accuracy_m ? Number(r.accuracy_m) : undefined,
          avatarEmoji: r.avatar_emoji || '🌿',
          avatarUrl: r.avatar_url || undefined,
          sharingUntil: Date.parse(r.sharing_until),
          updatedAt: Date.parse(r.updated_at),
        }));
        setPins(mapped);
        setSharingActive(mapped.some((p) => p.userId === uid));
        for (const p of mapped) {
          upsertOfflineWaypoint({
            id: `cached_${p.userId}`,
            name: `${p.name} (Cached Pin)`,
            lat: p.lat,
            lng: p.lng,
            accuracyM: p.accuracyM,
            source: 'cached_family_pin',
            updatedAt: p.updatedAt,
          });
        }
        if (mapped.length > 0 && mapRef.current) {
          const bounds = L.latLngBounds(mapped.map((p) => [p.lat, p.lng] as [number, number]));
          mapRef.current.fitBounds(bounds.pad(0.35), { maxZoom: 12 });
        }
      }
    } catch {}
  };

  useEffect(() => {
    loadRoomLocations();
    if (!activeRoomId || activeRoomId.startsWith('local_')) return;

    const ch = supabase
      .channel(`fp_room_map_${activeRoomId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'family_locations', filter: `room_id=eq.${activeRoomId}` },
        () => {
          loadRoomLocations();
        }
      )
      .subscribe();
    channelRef.current = ch;

    const purgeInterval = window.setInterval(() => {
      const now = Date.now();
      setPins((prev) => prev.filter((p) => p.sharingUntil > now));
    }, 30_000);

    return () => {
      window.clearInterval(purgeInterval);
      supabase.removeChannel(ch);
    };
  }, [activeRoomId]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const now = Date.now();
    const freshPins = pins.filter((p) => p.sharingUntil > now);

    // Flight-tracking dotted arcs connecting opted-in same-room family members
    if (freshPins.length > 1) {
      const coords = freshPins.map((p) => [p.lat, p.lng] as [number, number]);
      L.polyline(coords, { color: '#38bdf8', weight: 6, opacity: 0.28 }).addTo(layer);
      L.polyline(coords, { color: '#0ea5e9', weight: 2.5, opacity: 0.95, dashArray: '8 6' }).addTo(layer);
    }

    for (const pin of freshPins) {
      const minsAgo = Math.max(0, Math.round((now - pin.updatedAt) / 60_000));
      const safeName = escapeHtml(pin.name.slice(0, 16));
      const safeEmoji = escapeHtml(pin.avatarEmoji || '🌿');
      const avatarHtml = pin.avatarUrl
        ? `<img src="${escapeHtml(pin.avatarUrl)}" alt="${safeName}" style="width:28px;height:28px;border-radius:9999px;object-fit:cover;border:2px solid #4ade80;" />`
        : `<span style="width:28px;height:28px;border-radius:9999px;background:#103624;border:2px solid #4ade80;display:inline-flex;align-items:center;justify-content:center;font-size:14px;">${safeEmoji}</span>`;

      const icon = L.divIcon({
        className: 'fp-leaflet-pin',
        html: `
          <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:9999px;background:rgba(12,41,27,0.94);border:2px solid #4ade80;box-shadow:0 4px 14px rgba(0,0,0,0.45);white-space:nowrap;">
            ${avatarHtml}
            <span style="color:#f8fafc;font-weight:800;font-size:12px;">${safeName}</span>
            <span style="color:#86efac;font-size:10px;">${minsAgo}m</span>
          </div>
        `,
        iconSize: [155, 38],
        iconAnchor: [77, 19],
      });

      const marker = L.marker([pin.lat, pin.lng], { icon });
      marker.bindPopup(
        `<strong>${safeName}</strong><br/>Updated ${minsAgo === 0 ? 'just now' : `${minsAgo}m ago`}${
          pin.accuracyM ? ` (±${pin.accuracyM}m)` : ''
        }`
      );
      marker.addTo(layer);
    }
  }, [pins]);

  const handleShareLocation = async () => {
    setStatus('');
    if (!activeRoomId || activeRoomId.startsWith('local_')) {
      setStatus('Join a synced family room in Settings before sharing live location.');
      return;
    }

    setLocating(true);
    try {
      const allowed = await requestOptInLocationPermission();
      if (!allowed) {
        setStatus('Location permission denied. No coordinates shared.');
        return;
      }

      let lat: number;
      let lng: number;
      let accuracyM: number | undefined;

      try {
        const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: preciseMode, timeout: 10000 });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        accuracyM = Math.round(pos.coords.accuracy);
      } catch {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: preciseMode,
            timeout: 10000,
          })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        accuracyM = Math.round(pos.coords.accuracy);
      }

      if (!preciseMode) {
        lat = roundApproxCoord(lat);
        lng = roundApproxCoord(lng);
        accuracyM = 1100;
      }

      const uid = userId || (await ensureAnonymousAuth());
      if (!uid) throw new Error('Sign-in required.');

      const sharingUntil = new Date(Date.now() + shareMinutes * 60_000).toISOString();
      const { error } = await supabase.from('family_locations').upsert(
        {
          room_id: activeRoomId,
          user_id: uid,
          display_name: userName,
          avatar_emoji: userAvatarEmoji,
          avatar_url: userAvatarUrl || null,
          lat,
          lng,
          accuracy_m: accuracyM ?? null,
          sharing_enabled: true,
          sharing_until: sharingUntil,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'room_id,user_id' }
      );

      if (error) throw new Error(error.message);

      setSharingActive(true);
      mapRef.current?.flyTo([lat, lng], 12, { duration: 1.2 });
      setStatus(`Live pin shared with ${activeRoomName || 'your family'} for ${shareMinutes} min.`);
      loadRoomLocations();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to obtain GPS fix.');
    } finally {
      setLocating(false);
    }
  };

  const handleStopSharing = async () => {
    const uid = userId || (await ensureAnonymousAuth());
    if (uid && activeRoomId && !activeRoomId.startsWith('local_')) {
      await supabase
        .from('family_locations')
        .update({ sharing_enabled: false })
        .eq('room_id', activeRoomId)
        .eq('user_id', uid);
    }
    setSharingActive(false);
    setPins((prev) => prev.filter((p) => p.userId !== uid));
    setStatus('Stopped sharing location immediately.');
  };

  return (
    <div className="space-y-5 pb-8">
      <WavePanel compact>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2.5">
              <Compass className="w-7 h-7 text-[#fbbf24]" />
              Connect Me — Family Map
            </h1>
            <p className="text-xs text-[#dcfce7] mt-0.5">
              Opt-in GPS only • Visible strictly to {activeRoomName || 'your active family'} while timer is active
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={shareMinutes}
              onChange={(e) => setShareMinutes(Number(e.target.value) as 15 | 60)}
              className="min-h-[46px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-white"
            >
              <option value={15}>Share 15 min</option>
              <option value={60}>Share 60 min</option>
            </select>

            <button
              onClick={() => setPreciseMode(!preciseMode)}
              className="min-h-[46px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-[#86efac]"
            >
              {preciseMode ? 'Precise GPS' : 'Approx (~1km)'}
            </button>

            <button
              onClick={handleShareLocation}
              disabled={locating}
              className="min-h-[46px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs flex items-center gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
              {locating ? 'Locating...' : 'Detect & Share Location'}
            </button>

            {sharingActive && (
              <button
                onClick={handleStopSharing}
                className="min-h-[46px] px-4 rounded-xl fp-danger bg-[#e11d48] text-white font-extrabold text-xs flex items-center gap-1.5"
              >
                <PauseCircle className="w-4 h-4" /> Stop Sharing
              </button>
            )}
          </div>
        </div>
      </WavePanel>

      {status && (
        <p className="rounded-xl bg-[#0c291b] border border-[#3f7e52] px-4 py-2.5 text-xs font-bold text-[#86efac] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#fbbf24]" />
          {status}
        </p>
      )}

      {/* Map Canvas */}
      <div className="rounded-3xl overflow-hidden border-2 border-[#3f7e52] h-[380px] sm:h-[460px] bg-[#0c291b]">
        <div ref={mapContainerRef} className="w-full h-full z-10" />
      </div>

      {/* Same-Family Live Members + Consent-Respecting Call Action */}
      <section className="rounded-2xl fp-glass-green p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[#4ade80]" />
            Active Shared Pins ({pins.length})
          </h2>
          <span className="text-[11px] text-[#cbead5]">
            Lines show active room proximity only; calls still ring &amp; wait for Accept.
          </span>
        </div>

        {pins.length === 0 ? (
          <p className="text-xs text-[#cbead5]">
            No members in {activeRoomName || 'this room'} are sharing live GPS right now. Tap “Detect &amp; Share Location” when you want family to see you.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pins.map((pin) => (
              <div
                key={pin.userId}
                onClick={() => mapRef.current?.flyTo([pin.lat, pin.lng], 14)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') mapRef.current?.flyTo([pin.lat, pin.lng], 14);
                }}
                className="cursor-pointer rounded-xl bg-[#0c291b] border border-[#3f7e52] hover:border-[#38bdf8] p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white truncate">
                    {pin.avatarEmoji || '🦚'} {pin.name}
                  </p>
                  <p className="text-[10px] text-[#86efac]">
                    Tap to zoom • Updated {Math.max(0, Math.round((Date.now() - pin.updatedAt) / 60_000))}m ago
                  </p>
                </div>
                <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() =>
                      openExternalHttpUrl(
                        `https://www.google.com/maps/dir/?api=1&destination=${pin.lat},${pin.lng}`
                      )
                    }
                    className="w-10 h-10 rounded-xl bg-[#F59E0B] text-[#061826] flex items-center justify-center"
                    aria-label={`Directions to ${pin.name} in Google Maps`}
                    title="Open Directions in Google Maps"
                  >
                    <Navigation className="w-4 h-4" />
                  </button>
                  {pin.userId !== userId && (
                    <>
                      <button
                        onClick={() =>
                          initiateCall({
                            channelId: `dm:${pin.name.toLowerCase()}`,
                            mediaType: 'audio',
                            peerLabel: pin.name,
                            targetName: pin.name,
                          })
                        }
                        className="w-10 h-10 rounded-xl bg-[#22C55E] text-[#052e16] flex items-center justify-center"
                        aria-label={`Voice call ${pin.name}`}
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() =>
                          initiateCall({
                            channelId: `dm:${pin.name.toLowerCase()}`,
                            mediaType: 'video',
                            peerLabel: pin.name,
                            targetName: pin.name,
                          })
                        }
                        className="w-10 h-10 rounded-xl bg-[#3B82F6] text-white flex items-center justify-center"
                        aria-label={`Video call ${pin.name}`}
                      >
                        <Video className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
