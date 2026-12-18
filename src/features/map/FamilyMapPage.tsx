import { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Compass, Users, RefreshCw, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store/useAppStore';
import { fetchRegisteredFamilyUsers } from '../../services/profilePersistenceService';

interface FamilyPin {
  name: string;
  lat: number;
  lng: number;
  avatarEmoji?: string;
  avatarUrl?: string;
  isOnline?: boolean;
  city?: string;
  updatedAt: number;
}

const MAP_PINS_LS_KEY = 'fp_family_map_pins_v1';

const FALLBACK_CITIES: { label: string; lat: number; lng: number }[] = [
  { label: 'Hyderabad, IN', lat: 17.385, lng: 78.4867 },
  { label: 'Bengaluru, IN', lat: 12.9716, lng: 77.5946 },
  { label: 'Mumbai, IN', lat: 19.076, lng: 72.8777 },
  { label: 'New Delhi, IN', lat: 28.6139, lng: 77.209 },
  { label: 'London, UK', lat: 51.5072, lng: -0.1276 },
  { label: 'New York, US', lat: 40.7128, lng: -74.006 },
  { label: 'San Francisco, US', lat: 37.7749, lng: -122.4194 },
  { label: 'Toronto, CA', lat: 43.6532, lng: -79.3832 },
  { label: 'Dubai, UAE', lat: 25.2048, lng: 55.2708 },
  { label: 'Singapore, SG', lat: 1.3521, lng: 103.8198 },
  { label: 'Sydney, AU', lat: -33.8688, lng: 151.2093 },
];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadSavedPins(): FamilyPin[] {
  try {
    const raw = localStorage.getItem(MAP_PINS_LS_KEY);
    return raw ? (JSON.parse(raw) as FamilyPin[]) : [];
  } catch {
    return [];
  }
}

export default function FamilyMapPage() {
  const { userName } = useAppStore();
  const [pins, setPins] = useState<FamilyPin[]>(loadSavedPins);
  const [locating, setLocating] = useState(false);
  const [status, setStatus] = useState('');
  const [showCityFallback, setShowCityFallback] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const upsertPin = (pin: FamilyPin) => {
    setPins((prev) => {
      const next = [pin, ...prev.filter((p) => p.name.toLowerCase() !== pin.name.toLowerCase())];
      try {
        localStorage.setItem(MAP_PINS_LS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // 1. Initialize Leaflet Map + OpenStreetMap Tiles
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      worldCopyJump: true,
    }).setView([20, 78], 3);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // 2. Load real registered family users with lat/lng + subscribe to live broadcasts
  useEffect(() => {
    let active = true;
    fetchRegisteredFamilyUsers()
      .then((users) => {
        if (!active) return;
        const dbPins: FamilyPin[] = users
          .filter((u: any) => typeof u.lat === 'number' && typeof u.lng === 'number')
          .map((u: any) => ({
            name: String(u.name || 'Family'),
            lat: Number(u.lat),
            lng: Number(u.lng),
            avatarEmoji: u.avatarEmoji || u.avatar_emoji || '🌟',
            avatarUrl: u.avatarUrl || u.avatar_url || undefined,
            isOnline:
              typeof u.isOnline === 'boolean'
                ? u.isOnline
                : Date.now() - Number(u.lastSeen || u.last_seen || 0) < 120000,
            updatedAt: Number(u.lastSeen || u.last_seen || Date.now()),
          }));

        if (dbPins.length > 0) {
          setPins((prev) => {
            const byName = new Map<string, FamilyPin>();
            for (const p of prev) byName.set(p.name.toLowerCase(), p);
            for (const p of dbPins) byName.set(p.name.toLowerCase(), p);
            const merged = Array.from(byName.values());
            try {
              localStorage.setItem(MAP_PINS_LS_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
      })
      .catch(() => {});

    const ch = supabase.channel('family_map_world', {
      config: { broadcast: { self: false } },
    });

    ch.on('broadcast', { event: 'pin_update' }, ({ payload }) => {
      if (payload && typeof payload === 'object' && 'name' in payload) {
        const incoming = payload as FamilyPin;
        upsertPin({ ...incoming, isOnline: true });
      }
    }).subscribe();

    channelRef.current = ch;
    return () => {
      active = false;
      supabase.removeChannel(ch);
    };
  }, []);

  // 3. Render custom L.divIcon markers + glowing L.polyline connections
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const onlinePins = pins.filter((p) => p.isOnline || Date.now() - p.updatedAt < 120000);
    if (onlinePins.length > 1) {
      const coords = onlinePins.map((p) => [p.lat, p.lng] as [number, number]);
      L.polyline(coords, {
        color: '#38bdf8',
        weight: 7,
        opacity: 0.28,
      }).addTo(layer);
      L.polyline(coords, {
        color: '#22c55e',
        weight: 3,
        opacity: 0.9,
        dashArray: '8 6',
      }).addTo(layer);
    }

    for (const pin of pins) {
      const isOnline = pin.isOnline || Date.now() - pin.updatedAt < 120000;
      const safeName = escapeHtml(pin.name.slice(0, 14));
      const safeEmoji = escapeHtml(pin.avatarEmoji || '🌟');
      const avatarHtml = pin.avatarUrl
        ? `<img src="${escapeHtml(pin.avatarUrl)}" alt="${safeName}" style="width:28px;height:28px;border-radius:9999px;object-fit:cover;border:2px solid #22c55e;" />`
        : `<span style="width:28px;height:28px;border-radius:9999px;background:#163024;border:2px solid #22c55e;display:inline-flex;align-items:center;justify-content:center;font-size:15px;">${safeEmoji}</span>`;

      const dotHtml = isOnline
        ? `<span style="width:9px;height:9px;border-radius:9999px;background:#22c55e;border:1.5px solid #052e16;display:inline-block;flex-shrink:0;"></span>`
        : '';

      const icon = L.divIcon({
        className: 'fp-leaflet-pin',
        html: `
          <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:9999px;background:rgba(11,11,15,0.92);border:2px solid ${
            isOnline ? '#22c55e' : '#3f7e52'
          };box-shadow:0 4px 14px rgba(0,0,0,0.45);white-space:nowrap;">
            ${avatarHtml}
            <span style="color:#f8fafc;font-weight:800;font-size:12px;">${safeName}</span>
            ${dotHtml}
          </div>
        `,
        iconSize: [140, 38],
        iconAnchor: [70, 19],
      });

      const marker = L.marker([pin.lat, pin.lng], { icon });
      marker.bindPopup(
        `<strong>${safeName}</strong><br/>${
          pin.city ? escapeHtml(pin.city) : `${pin.lat.toFixed(3)}, ${pin.lng.toFixed(3)}`
        }<br/>${isOnline ? '🟢 Online now' : 'Recently seen'}`
      );
      marker.addTo(layer);
    }
  }, [pins]);

  const broadcastAndSavePin = async (lat: number, lng: number, city?: string) => {
    const avatarEmoji = localStorage.getItem('fp_avatar_emoji') || '🌟';
    const avatarUrl = localStorage.getItem('fp_avatar_url') || undefined;
    const now = Date.now();

    const pin: FamilyPin = {
      name: userName,
      lat,
      lng,
      avatarEmoji,
      avatarUrl,
      isOnline: true,
      city,
      updatedAt: now,
    };

    upsertPin(pin);
    mapRef.current?.flyTo([lat, lng], 11, { duration: 1.4 });

    try {
      await supabase.from('family_users').upsert(
        {
          name: userName,
          lat,
          lng,
          last_seen: now,
        },
        { onConflict: 'name' }
      );
    } catch {}

    try {
      await channelRef.current?.send({
        type: 'broadcast',
        event: 'pin_update',
        payload: pin,
      });
    } catch {}

    setStatus(`Connected ${userName}${city ? ` (${city})` : ''} on the Family World Map!`);
  };

  const handleConnectMe = () => {
    setStatus('');
    if (!navigator.geolocation) {
      setShowCityFallback(true);
      setStatus('GPS not available on this device — pick your city below!');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocating(false);
        setShowCityFallback(false);
        await broadcastAndSavePin(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLocating(false);
        setShowCityFallback(true);
        setStatus('Location permission denied — pick your city below to drop your pin!');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#F4F4F6] flex items-center gap-2.5">
            <Compass className="w-7 h-7 text-[#22C55E]" />
            Family World Map
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Real interactive OpenStreetMap showing where everyone in the family is connected.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleConnectMe}
            disabled={locating}
            className="min-h-[52px] px-5 rounded-2xl bg-[#22C55E] text-black font-extrabold flex items-center gap-2 shadow-lg"
          >
            {locating ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <MapPin className="w-5 h-5" />
            )}
            {locating ? 'Locating...' : 'Connect Me'}
          </button>
          <button
            onClick={() => setShowCityFallback((s) => !s)}
            className="min-h-[52px] px-4 rounded-2xl bg-[#20202A] border border-[#272733] text-[#F4F4F6] font-bold text-sm"
          >
            Pick City
          </button>
        </div>
      </div>

      {status && (
        <div className="rounded-xl bg-[#22C55E]/15 border border-[#22C55E]/30 px-4 py-3 text-sm text-[#22C55E] font-semibold flex items-center gap-2">
          <Sparkles className="w-5 h-5 flex-shrink-0" />
          <span>{status}</span>
        </div>
      )}

      {showCityFallback && (
        <div className="rounded-2xl bg-[#16161D] border border-[#272733] p-4 space-y-3">
          <p className="text-xs font-bold text-[#A1A1AA] uppercase">Select Your City</p>
          <div className="flex flex-wrap gap-2">
            {FALLBACK_CITIES.map((c) => (
              <button
                key={c.label}
                onClick={() => {
                  broadcastAndSavePin(c.lat, c.lng, c.label);
                  setShowCityFallback(false);
                }}
                className="min-h-[48px] px-4 rounded-xl bg-[#20202A] hover:bg-[#3B82F6] text-[#F4F4F6] text-sm font-bold transition-colors"
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Real Interactive Leaflet Map */}
      <div className="rounded-3xl overflow-hidden border-2 border-[#3f7e52] shadow-xl bg-[#0B2D3F]">
        <div ref={mapContainerRef} className="w-full h-[380px] sm:h-[460px] z-0" />
      </div>

      {/* Connected Members List */}
      <section className="rounded-2xl bg-[#16161D] border border-[#272733] p-5 space-y-3">
        <h2 className="font-extrabold text-[#F4F4F6] flex items-center gap-2">
          <Users className="w-5 h-5 text-[#fbbf24]" />
          Connected Family Pins ({pins.length})
        </h2>
        {pins.length === 0 ? (
          <p className="text-sm text-[#A1A1AA]">
            No pins dropped yet. Tap <strong>Connect Me</strong> above to appear on the map!
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pins.map((pin) => (
              <button
                key={pin.name}
                onClick={() => mapRef.current?.flyTo([pin.lat, pin.lng], 11, { duration: 1.1 })}
                className="rounded-xl bg-[#0B0B0F] border border-[#272733] hover:border-[#22C55E] p-3.5 flex items-center justify-between gap-2 text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {pin.avatarUrl ? (
                    <img
                      src={pin.avatarUrl}
                      alt={pin.name}
                      className="w-9 h-9 rounded-full object-cover border border-[#22C55E]"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-[#163024] border border-[#22C55E] flex items-center justify-center text-base">
                      {pin.avatarEmoji || '🌟'}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#F4F4F6] truncate flex items-center gap-1.5">
                      {pin.name}
                      {pin.isOnline && (
                        <span className="w-2 h-2 rounded-full bg-[#22C55E] inline-block" />
                      )}
                    </p>
                    <p className="text-xs text-[#A1A1AA] truncate">
                      {pin.city || `${pin.lat.toFixed(2)}, ${pin.lng.toFixed(2)}`}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#22C55E] flex-shrink-0">
                  Locate →
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
