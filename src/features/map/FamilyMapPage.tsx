import { useState, useEffect, useRef } from 'react';
import { MapPin, Compass, Users, RefreshCw, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAppStore } from '../../store/useAppStore';

interface FamilyPin {
  name: string;
  lat: number;
  lng: number;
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

function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng + 180) / 360) * 1000;
  const y = ((90 - lat) / 180) * 500;
  return { x, y };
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

  useEffect(() => {
    const ch = supabase.channel('family_map_world', {
      config: { broadcast: { self: false } },
    });

    ch.on('broadcast', { event: 'pin_update' }, ({ payload }) => {
      if (payload && typeof payload === 'object' && 'name' in payload) {
        upsertPin(payload as FamilyPin);
      }
    }).subscribe();

    channelRef.current = ch;
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const broadcastPin = async (lat: number, lng: number, city?: string) => {
    const pin: FamilyPin = {
      name: userName,
      lat,
      lng,
      city,
      updatedAt: Date.now(),
    };
    upsertPin(pin);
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
      setStatus('GPS not available — pick your city below!');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocating(false);
        setShowCityFallback(false);
        await broadcastPin(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLocating(false);
        setShowCityFallback(true);
        setStatus('Location permission denied — pick your city below to drop your pin!');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const projected = pins.map((p) => ({
    ...p,
    ...projectLatLng(p.lat, p.lng),
  }));

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#F4F4F6] flex items-center gap-2.5">
            <Compass className="w-7 h-7 text-[#22C55E]" />
            Find & Connect Me (Family World Map)
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-0.5">
            Drop your glowing pin and see where everyone in the family is connected in real time.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleConnectMe}
            disabled={locating}
            className="min-h-[52px] px-5 rounded-2xl bg-[#22C55E] text-black font-extrabold flex items-center gap-2 shadow-lg"
          >
            {locating ? <RefreshCw className="w-5 h-5 animate-spin" /> : <MapPin className="w-5 h-5" />}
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
          {status}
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
                  broadcastPin(c.lat, c.lng, c.label);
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

      {/* Game-Style SVG World Map */}
      <div className="rounded-3xl bg-[#0B2D3F] border-2 border-[#3f7e52] overflow-hidden shadow-xl">
        <svg viewBox="0 0 1000 500" className="w-full h-auto block select-none">
          <defs>
            <linearGradient id="fp-ocean" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f3d5e" />
              <stop offset="100%" stopColor="#0a2940" />
            </linearGradient>
          </defs>
          <rect width="1000" height="500" fill="url(#fp-ocean)" />

          {/* Subtle latitude/longitude grid */}
          {[100, 200, 300, 400].map((y) => (
            <line key={`lat-${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="#1e5b7a" strokeWidth="1" strokeDasharray="4 6" />
          ))}
          {[200, 400, 600, 800].map((x) => (
            <line key={`lng-${x}`} x1={x} y1="0" x2={x} y2="500" stroke="#1e5b7a" strokeWidth="1" strokeDasharray="4 6" />
          ))}

          {/* Stylized Game Continents */}
          {/* North America */}
          <path d="M90,70 L240,60 L290,115 L255,185 L210,235 L165,215 L120,165 Z" fill="#228B4E" stroke="#4ade80" strokeWidth="2" />
          {/* South America */}
          <path d="M235,255 L315,275 L340,340 L295,435 L255,445 L240,355 Z" fill="#228B4E" stroke="#4ade80" strokeWidth="2" />
          {/* Europe */}
          <path d="M450,80 L560,70 L585,125 L520,155 L455,145 Z" fill="#228B4E" stroke="#4ade80" strokeWidth="2" />
          {/* Africa */}
          <path d="M460,175 L565,175 L605,255 L565,375 L505,390 L470,295 L445,230 Z" fill="#228B4E" stroke="#4ade80" strokeWidth="2" />
          {/* Asia */}
          <path d="M575,65 L830,85 L875,170 L810,255 L715,275 L645,220 L585,165 Z" fill="#228B4E" stroke="#4ade80" strokeWidth="2" />
          {/* Australia */}
          <path d="M775,320 L880,325 L905,390 L835,420 L775,380 Z" fill="#228B4E" stroke="#4ade80" strokeWidth="2" />

          {/* Connecting lines between family pins */}
          {projected.length > 1 &&
            projected.slice(1).map((pin) => (
              <line
                key={`link-${pin.name}`}
                x1={projected[0].x}
                y1={projected[0].y}
                x2={pin.x}
                y2={pin.y}
                stroke="#fbbf24"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                opacity="0.85"
              />
            ))}

          {/* Glowing Pulsing Family Pins */}
          {projected.map((pin) => (
            <g key={pin.name} transform={`translate(${pin.x}, ${pin.y})`}>
              <circle r="16" fill="#fbbf24" opacity="0.28">
                <animate attributeName="r" values="10;22;10" dur="2.2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.45;0.1;0.45" dur="2.2s" repeatCount="indefinite" />
              </circle>
              <circle r="8" fill="#fbbf24" stroke="#ffffff" strokeWidth="2.5" />
              <rect x="-46" y="-34" width="92" height="22" rx="8" fill="#0B0B0F" opacity="0.9" />
              <text
                x="0"
                y="-19"
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="12"
                fontWeight="800"
              >
                {pin.name.slice(0, 12)}
              </text>
            </g>
          ))}
        </svg>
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
              <div
                key={pin.name}
                className="rounded-xl bg-[#0B0B0F] border border-[#272733] p-3.5 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-sm text-[#F4F4F6]">{pin.name}</p>
                  <p className="text-xs text-[#A1A1AA]">
                    {pin.city || `${pin.lat.toFixed(2)}, ${pin.lng.toFixed(2)}`}
                  </p>
                </div>
                <span className="text-[11px] font-bold text-[#22C55E]">
                  {new Date(pin.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
