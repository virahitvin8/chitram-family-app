import { useState, useRef, useEffect, createContext, useContext, useId } from "react";
import { supabase } from "@/lib/supabase";
import {
  Film, Download, Star, Clock, Search, LogOut, Plus, X,
  Settings, Users, MessageSquare, Check, Trash2, Eye, EyeOff,
  Bell, CheckCircle2, Play, Globe, Heart, Bookmark, BookmarkCheck,
  BarChart2, TrendingUp, Calendar, Filter, Sparkles, Clapperboard,
} from "lucide-react";
import familyPhoto from "@/imports/image-1.png";
import officialLogo from "@/imports/image-2.png";

// ─── Language System ──────────────────────────────────────────────────────────

type Lang = "en" | "te";

const STRINGS = {
  en: {
    appName: "CHITRAM",
    ngrkOnly: "NGRK Families Only",
    ngrkSub: "Neelam · Gangisetty · Ramisetty · Kola",
    familyLogin: "Family Login",
    admin: "Admin",
    ngrkFamilyLogin: "NGRK Family Login",
    enterFullName: "Tap your name or type below",
    yourFullName: "Your Full Name",
    namePlaceholder: "e.g. Akshit, Ramesh Neelam...",
    nameRequired: "Please enter your full name",
    ngrkError: "Access restricted to NGRK families only — Neelam, Gangisetty, Ramisetty or Kola.",
    nameSaved: "Your name is saved — you won't need to log in again on this device.",
    enterApp: "Enter Chitram →",
    adminAccess: "Admin Access",
    contentMgmt: "Content management only",
    password: "Password",
    enterPassword: "Enter password",
    wrongPassword: "Wrong password",
    adminLogin: "Admin Login",
    footer: "Made with ❤️ by Akshit · NGRK Families",
    allMovies: "All Telugu Movies",
    downloaded: "Downloads",
    favorites: "Favourites",
    watchLater: "Watch Later",
    latestFirst: "Latest first",
    today: "Today",
    yesterday: "Yesterday",
    daysAgo: "days ago",
    noMoviesYet: "No movies yet — check back soon!",
    noMoviesSection: "No movies in this section",
    noDownloads: "No downloads yet",
    noDownloadsSub: "Movies you download will appear here",
    noFavorites: "No favourites yet",
    noFavoritesSub: "Tap ❤️ on any movie to save it",
    noWatchLater: "No Watch Later movies",
    noWatchLaterSub: "Tap 🔖 on any movie to save it",
    searchPlaceholder: "Search by title, actor, genre...",
    resultsFor: "Results for",
    requestMovie: "Request Movie",
    downloadMovie: "Download",
    streamOnline: "▶ Stream Online",
    downloadedAgain: "Downloaded ✓",
    streamNote: "Opens in your mobile video player. Direct link — no ads.",
    addedAgo: "Added",
    noAds: "No Ads · Direct Link",
    requestAMovie: "Request a Movie",
    tellUs: "Tell us what you want to watch",
    movieNameLabel: "Movie Name (Telugu)",
    moviePlaceholder: "e.g. Pushpa 3, RRR 2...",
    requestingAs: "Requesting as",
    submitRequest: "Submit Request",
    requestSent: "Request Sent!",
    adminWillAdd: "Admin will add it soon",
    postMovie: "Post Movie",
    library: "Library",
    requests: "Requests",
    analytics: "Analytics",
    postNewMovie: "Post New Movie",
    moviePosted: "Movie posted! Family members will see it instantly.",
    titleLabel: "Movie Title (English)",
    titlePlaceholder: "e.g. Pushpa 2: The Rule",
    teluguTitleLabel: "Telugu Title (optional)",
    teluguTitlePlaceholder: "తెలుగు పేరు",
    actorLabel: "Lead Actor (optional)",
    actorPlaceholder: "e.g. Allu Arjun",
    genreLabel: "Genre",
    downloadLink: "Download / Video Link *",
    downloadLinkPlaceholder: "Paste Google Drive / OneDrive / direct link",
    downloadLinkNote: "When family taps Stream or Download, they go directly to this link — no ads.",
    posterUrl: "Poster Image URL",
    posterPlaceholder: "https://... (leave blank for default)",
    year: "Year",
    duration: "Duration",
    durationPlaceholder: "2h 30m",
    quality: "Quality",
    section: "Section",
    postMovieBtn: "Post Movie to App",
    noMoviesAdmin: "No movies posted yet. Use \"Post Movie\" to add one.",
    noRequests: "No movie requests yet.",
    pending: "Pending",
    done: "Mark Done",
    logout: "Logout",
    family: "Family",
    kids: "Kids",
    ngrkFamilies: "NGRK FAMILIES",
    cancel: "Cancel",
    addMovie: "Add Movie",
    movies: "Movies",
    telugu: "తెలుగు",
    english: "English",
    rateThis: "Rate this movie",
    yourRating: "Your rating",
    totalDownloads: "Total Downloads",
    totalFavorites: "Total Favourites",
    totalRequests: "Total Requests",
    pendingRequests: "Pending",
    fulfilledRequests: "Fulfilled",
    totalMovies: "Total Movies",
    hdMovies: "HD Movies",
    dvdMovies: "DVD Movies",
    kidsMovies: "Kids Movies",
    newThisWeek: "Added This Week",
    mostFavourited: "Most Favourited",
    noAnalytics: "Post some movies to see analytics",
  },
  te: {
    appName: "చిత్రం",
    ngrkOnly: "NGRK కుటుంబాలు మాత్రమే",
    ngrkSub: "నీలం · గంగిశెట్టి · రామిశెట్టి · కొల",
    familyLogin: "కుటుంబ లాగిన్",
    admin: "అడ్మిన్",
    ngrkFamilyLogin: "NGRK కుటుంబ లాగిన్",
    enterFullName: "మీ పేరు నొక్కండి లేదా టైప్ చేయండి",
    yourFullName: "మీ పూర్తి పేరు",
    namePlaceholder: "ఉదా. అక్షిత్, రమేశ్ నీలం...",
    nameRequired: "దయచేసి మీ పూర్తి పేరు నమోదు చేయండి",
    ngrkError: "NGRK కుటుంబాలకు మాత్రమే యాక్సెస్ — నీలం, గంగిశెట్టి, రామిశెట్టి లేదా కొల.",
    nameSaved: "మీ పేరు సేవ్ అయింది — మళ్ళీ లాగిన్ అవసరం లేదు.",
    enterApp: "చిత్రంలో ప్రవేశించండి →",
    adminAccess: "అడ్మిన్ యాక్సెస్",
    contentMgmt: "కంటెంట్ నిర్వహణ మాత్రమే",
    password: "పాస్వర్డ్",
    enterPassword: "పాస్వర్డ్ నమోదు చేయండి",
    wrongPassword: "తప్పు పాస్వర్డ్",
    adminLogin: "అడ్మిన్ లాగిన్",
    footer: "అక్షిత్ ప్రేమతో తయారు చేశారు ❤️ · NGRK కుటుంబాలు",
    allMovies: "అన్ని తెలుగు సినిమాలు",
    downloaded: "డౌన్లోడ్లు",
    favorites: "ఇష్టమైనవి",
    watchLater: "తర్వాత చూడండి",
    latestFirst: "కొత్తవి ముందు",
    today: "నేడు",
    yesterday: "నిన్న",
    daysAgo: "రోజుల క్రితం",
    noMoviesYet: "ఇంకా సినిమాలు లేవు — త్వరలో వస్తాయి!",
    noMoviesSection: "ఈ విభాగంలో సినిమాలు లేవు",
    noDownloads: "ఇంకా డౌన్లోడ్లు లేవు",
    noDownloadsSub: "మీరు డౌన్లోడ్ చేసిన సినిమాలు ఇక్కడ కనిపిస్తాయి",
    noFavorites: "ఇంకా ఇష్టమైనవి లేవు",
    noFavoritesSub: "ఏదైనా సినిమాపై ❤️ నొక్కండి",
    noWatchLater: "తర్వాత చూడాల్సిన సినిమాలు లేవు",
    noWatchLaterSub: "ఏదైనా సినిమాపై 🔖 నొక్కండి",
    searchPlaceholder: "శీర్షిక, నటుడు, శైలి ద్వారా వెతకండి...",
    resultsFor: "ఫలితాలు",
    requestMovie: "సినిమా అభ్యర్థన",
    downloadMovie: "డౌన్లోడ్",
    streamOnline: "▶ ఆన్లైన్లో చూడండి",
    downloadedAgain: "డౌన్లోడ్ ✓",
    streamNote: "మీ మొబైల్ వీడియో ప్లేయర్‌లో తెరుచుకుంటుంది. ప్రకటనలు లేవు.",
    addedAgo: "జోడించారు",
    noAds: "ప్రకటనలు లేవు · నేరుగా లింక్",
    requestAMovie: "సినిమా అభ్యర్థించండి",
    tellUs: "మీకు ఏ సినిమా కావాలో చెప్పండి",
    movieNameLabel: "సినిమా పేరు (తెలుగు)",
    moviePlaceholder: "ఉదా. పుష్ప 3, RRR 2...",
    requestingAs: "పేరుతో అభ్యర్థిస్తున్నారు",
    submitRequest: "అభ్యర్థన పంపండి",
    requestSent: "అభ్యర్థన పంపబడింది!",
    adminWillAdd: "అడ్మిన్ త్వరలో జోడిస్తారు",
    postMovie: "సినిమా పోస్ట్",
    library: "లైబ్రరీ",
    requests: "అభ్యర్థనలు",
    analytics: "విశ్లేషణలు",
    postNewMovie: "కొత్త సినిమా పోస్ట్ చేయండి",
    moviePosted: "సినిమా పోస్ట్ అయింది! కుటుంబ సభ్యులు వెంటనే చూస్తారు.",
    titleLabel: "సినిమా పేరు (ఇంగ్లిష్)",
    titlePlaceholder: "ఉదా. పుష్ప 2: ది రూల్",
    teluguTitleLabel: "తెలుగు పేరు (ఐచ్ఛికం)",
    teluguTitlePlaceholder: "తెలుగు పేరు",
    actorLabel: "ప్రధాన నటుడు (ఐచ్ఛికం)",
    actorPlaceholder: "ఉదా. అల్లు అర్జున్",
    genreLabel: "శైలి",
    downloadLink: "డౌన్లోడ్ / వీడియో లింక్ *",
    downloadLinkPlaceholder: "Google Drive / OneDrive / నేరుగా లింక్ పేస్ట్ చేయండి",
    downloadLinkNote: "కుటుంబం స్ట్రీమ్ లేదా డౌన్లోడ్ నొక్కినప్పుడు నేరుగా ఈ లింక్‌కు వెళ్తారు.",
    posterUrl: "పోస్టర్ చిత్రం URL",
    posterPlaceholder: "https://... (ఖాళీగా వదిలితే డిఫాల్ట్)",
    year: "సంవత్సరం",
    duration: "వ్యవధి",
    durationPlaceholder: "2గం 30ని",
    quality: "నాణ్యత",
    section: "విభాగం",
    postMovieBtn: "యాప్‌లో సినిమా పోస్ట్ చేయండి",
    noMoviesAdmin: "ఇంకా సినిమాలు పోస్ట్ కాలేదు.",
    noRequests: "ఇంకా సినిమా అభ్యర్థనలు లేవు.",
    pending: "పెండింగ్",
    done: "పూర్తయింది",
    logout: "లాగ్అవుట్",
    family: "కుటుంబం",
    kids: "పిల్లలు",
    ngrkFamilies: "NGRK కుటుంబాలు",
    cancel: "రద్దు",
    addMovie: "సినిమా జోడించు",
    movies: "సినిమాలు",
    telugu: "తెలుగు",
    english: "English",
    rateThis: "సినిమాను రేట్ చేయండి",
    yourRating: "మీ రేటింగ్",
    totalDownloads: "మొత్తం డౌన్లోడ్లు",
    totalFavorites: "మొత్తం ఇష్టమైనవి",
    totalRequests: "మొత్తం అభ్యర్థనలు",
    pendingRequests: "పెండింగ్",
    fulfilledRequests: "పూర్తయినవి",
    totalMovies: "మొత్తం సినిమాలు",
    hdMovies: "HD సినిమాలు",
    dvdMovies: "DVD సినిమాలు",
    kidsMovies: "పిల్లల సినిమాలు",
    newThisWeek: "ఈ వారం జోడించారు",
    mostFavourited: "ఎక్కువగా ఇష్టపడినవి",
    noAnalytics: "విశ్లేషణలు చూడటానికి సినిమాలు పోస్ట్ చేయండి",
  },
} as const;

type Strings = typeof STRINGS.en;
const LangContext = createContext<{ lang: Lang; t: Strings; setLang: (l: Lang) => void }>({
  lang: "en", t: STRINGS.en, setLang: () => {},
});
function useLang() { return useContext(LangContext); }

// ─── Types ────────────────────────────────────────────────────────────────────

type Quality = "HD" | "DVD";
type Category = "Family" | "Kids";
type Genre = "Drama" | "Comedy" | "Action" | "Thriller" | "Cartoon" | "Animation" | "Learning" | "Romance" | "Other";
type MainTab = "ALL" | "HD" | "DVD" | "DOWNLOADED" | "FAVORITES" | "LATER";
type SubTab = "Family" | "Kids";
type AdminTab = "add" | "movies" | "requests" | "analytics";

interface Movie {
  id: string;
  title: string;
  teluguTitle?: string;
  actor?: string;
  genre?: Genre;
  year: number;
  poster: string;
  quality: Quality;
  category: Category;
  videoUrl: string;
  downloadable?: boolean;
  releaseDate?: string;
  uploadedAt: number;
  rating?: string;
  duration?: string;
}

interface MovieRequest {
  id: string;
  movieName: string;
  requestedBy: string;
  timestamp: number;
  status: "pending" | "fulfilled";
}

interface User {
  name: string;
  role: "family" | "admin";
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ADMIN_PASSWORD = "chitram2024";
const LS_MOVIES      = "chitram_movies";
const LS_REQUESTS    = "chitram_requests";
const LS_USER        = "chitram_user";
const LS_DOWNLOADS   = "chitram_downloads";
const LS_FAVORITES   = "chitram_favorites";
const LS_WATCHLATER  = "chitram_watchlater";
const LS_RATINGS     = "chitram_ratings";
const LS_LANG        = "chitram_lang";
const LS_LASTVISIT   = "chitram_lastvisit";

const GENRES: Genre[] = ["Action", "Drama", "Comedy", "Romance", "Thriller", "Cartoon", "Animation", "Learning", "Other"];

const NGRK_FAMILIES = [
  { surname: "Neelam",     color: "amber",   members: ["Akshit", "Ramesh", "Vimala"] },
  { surname: "Gangisetty", color: "emerald", members: ["Muni Kumar", "Pardvin", "Guna Sai"] },
  { surname: "Ramisetty",  color: "blue",    members: ["Sreenu"] },
  { surname: "Kola",       color: "purple",  members: ["Divya", "Siva"] },
] as const;

const NGRK_FIRST_NAMES = NGRK_FAMILIES.flatMap((f) => f.members.map((m) => m.toLowerCase()));
const NGRK_SURNAMES    = NGRK_FAMILIES.map((f) => f.surname.toLowerCase());

function isNGRKMember(name: string): boolean {
  const lower = name.toLowerCase().trim();
  if (NGRK_FIRST_NAMES.includes(lower)) return true;
  return NGRK_SURNAMES.some((s) => lower.includes(s));
}

const FAMILY_COLOR: Record<string, string> = {
  amber:   "bg-amber-500/15 text-amber-400 border-amber-500/30",
  emerald: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  blue:    "bg-blue-500/15 text-blue-400 border-blue-500/30",
  purple:  "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function dayLabel(ts: number, t: Strings): string {
  const now = new Date();
  const d = new Date(ts);
  const diffDays = Math.floor((now.setHours(0,0,0,0) - d.setHours(0,0,0,0)) / 86400000);
  if (diffDays === 0) return t.today;
  if (diffDays === 1) return t.yesterday;
  return `${diffDays} ${t.daysAgo}`;
}

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function useLocalStorage<T>(key: string, defaultVal: T): [T, (v: T) => void] {
  const [val, setVal] = useState<T>(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : defaultVal; }
    catch { return defaultVal; }
  });
  const set = (v: T) => { setVal(v); localStorage.setItem(key, JSON.stringify(v)); };
  return [val, set];
}

// ─── CHITRAM MAGIC LOGO ───────────────────────────────────────────────────────
// Matches image-2.png: cosmic "C" film reel, gold + navy, live animations

function ChitramLogo({ size = 44, spin = false }: { size?: number; spin?: boolean }) {
  const raw = useId();
  const id = raw.replace(/:/g, ""); // safe for SVG IDs

  // ── helpers ──────────────────────────────────────────────────────────────
  // Point on circle at angle α (degrees CW from 12 o'clock)
  const pt = (r: number, α: number) => ({
    x: 100 + r * Math.sin((α * Math.PI) / 180),
    y: 100 - r * Math.cos((α * Math.PI) / 180),
  });

  // 4-point sparkle star path
  const sparkPath = (x: number, y: number, R: number) => {
    const r = R * 0.15;
    return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const angle = (i * 45 - 90) * (Math.PI / 180);
      const len = i % 2 === 0 ? R : r;
      return `${i === 0 ? "M" : "L"} ${(x + len * Math.cos(angle)).toFixed(2)} ${(y + len * Math.sin(angle)).toFixed(2)}`;
    }).join(" ") + " Z";
  };

  // ── data ─────────────────────────────────────────────────────────────────
  // C arc: from 55° to 305° CW from top (250° arc, opening right)
  // Film holes: 12 evenly along the arc
  const filmHoles = Array.from({ length: 12 }, (_, k) => {
    const α = 55 + k * (250 / 11);
    return { α, outer: pt(91, α), inner: pt(69, α) };
  });

  // Sparkle stars: positions that match image-2.png layout
  const stars = [
    { x: 168, y: 27,  R: 10, color: "#fff9d4", delay: 0 },
    { x: 22,  y: 34,  R: 8,  color: "#c8e8ff", delay: 0.5 },
    { x: 174, y: 173, R: 9,  color: "#fff9d4", delay: 1.0 },
    { x: 18,  y: 170, R: 7,  color: "#a0ccff", delay: 1.5 },
    { x: 100, y: 8,   R: 7,  color: "#fff9d4", delay: 0.8 },
    { x: 55,  y: 60,  R: 5,  color: "#c8e8ff", delay: 0.3 },
    { x: 152, y: 52,  R: 4,  color: "#fff5a0", delay: 1.2 },
    { x: 48,  y: 148, R: 4,  color: "#a0ccff", delay: 0.7 },
  ];

  // Tiny background star-field dots
  const bgDots = [
    { x:72,y:18 },{ x:130,y:15 },{ x:172,y:50 },{ x:188,y:100 },
    { x:178,y:150 },{ x:145,y:186 },{ x:100,y:192 },{ x:55,y:186 },
    { x:22,y:150 },{ x:12,y:100 },{ x:22,y:50 },{ x:55,y:18 },
    { x:118,y:28 },{ x:38,y:70 },{ x:30,y:132 },{ x:166,y:132 },
    { x:162,y:70 },{ x:82,y:178 },{ x:65,y:40 },{ x:142,y:40 },
  ];

  // C arc endpoints
  const cStart = pt(80, 55);  // upper-right
  const cEnd   = pt(80, 305); // lower-right

  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none"
      xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chitram logo">
      <defs>
        {/* ── Gradients ── */}
        <radialGradient id={`${id}bg`} cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#0d1b4b" />
          <stop offset="65%"  stopColor="#090e28" />
          <stop offset="100%" stopColor="#07091a" />
        </radialGradient>

        <linearGradient id={`${id}gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor="#ffe8a0" />
          <stop offset="30%"  stopColor="#f0b429" />
          <stop offset="70%"  stopColor="#f0b429" />
          <stop offset="100%" stopColor="#c8820a" />
        </linearGradient>

        <radialGradient id={`${id}neb`} cx="35%" cy="50%" r="75%">
          <stop offset="0%"   stopColor="#7090ff" stopOpacity="0.55" />
          <stop offset="45%"  stopColor="#3050bb" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#07091a"  stopOpacity="0" />
        </radialGradient>

        <radialGradient id={`${id}gem`} cx="30%" cy="25%" r="70%">
          <stop offset="0%"   stopColor="#fffbea" />
          <stop offset="40%"  stopColor="#f0b429" />
          <stop offset="100%" stopColor="#7a5000" />
        </radialGradient>

        {/* ── Filters ── */}
        <filter id={`${id}cGlow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={`${id}sGlow`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>

        {/* ── CSS keyframe animations ── */}
        <style>{`
          @keyframes ${id}pulse {
            0%,100%{opacity:.45} 50%{opacity:1}
          }
          @keyframes ${id}nebula {
            0%,100%{opacity:.55;transform:scale(1)} 50%{opacity:.9;transform:scale(1.05)}
          }
          @keyframes ${id}twinkle0 {
            0%,100%{opacity:.15;transform:scale(.6)} 50%{opacity:1;transform:scale(1.15)}
          }
          @keyframes ${id}twinkle1 {
            0%,100%{opacity:.25;transform:scale(.7)} 60%{opacity:1;transform:scale(1.1)}
          }
          @keyframes ${id}twinkle2 {
            0%,100%{opacity:.1;transform:scale(.5)} 40%{opacity:.9;transform:scale(1.2)}
          }
          @keyframes ${id}ring {
            from{transform:rotate(0deg)} to{transform:rotate(360deg)}
          }
          @keyframes ${id}ringR {
            from{transform:rotate(0deg)} to{transform:rotate(-360deg)}
          }
          @keyframes ${id}gemPulse {
            0%,100%{opacity:.9} 50%{opacity:1;filter:brightness(1.3)}
          }
          @keyframes ${id}dotField {
            0%,100%{opacity:.2} 50%{opacity:.6}
          }
        `}</style>
      </defs>

      {/* ══ LAYER 0: Cosmic background ══ */}
      <circle cx="100" cy="100" r="99" fill={`url(#${id}bg)`} />

      {/* Outer border ring */}
      <circle cx="100" cy="100" r="98" stroke="#f0b429" strokeWidth="0.6" opacity="0.25" />
      <circle cx="100" cy="100" r="94" stroke="#4060cc" strokeWidth="0.4" opacity="0.2" />

      {/* ══ LAYER 1: Star field ══ */}
      {bgDots.map((d, i) => (
        <circle key={`bd${i}`} cx={d.x} cy={d.y}
          r={0.6 + (i % 4) * 0.35}
          fill={i % 3 === 0 ? "#a0c8ff" : "#ffffff"}
          opacity={0.15 + (i % 5) * 0.08}
          style={{
            animation: `${id}twinkle${i%3} ${2.2 + i*0.28}s ease-in-out infinite ${i*0.15}s`,
            transformOrigin: `${d.x}px ${d.y}px`,
          }}
        />
      ))}

      {/* ══ LAYER 2: Nebula glow (inside the C opening) ══ */}
      <ellipse cx="68" cy="100" rx="60" ry="68"
        fill={`url(#${id}neb)`}
        style={{
          animation: `${id}nebula 4s ease-in-out infinite`,
          transformOrigin: "68px 100px",
        }}
      />
      {/* Secondary warm nebula */}
      <ellipse cx="75" cy="100" rx="38" ry="42"
        fill="#f0b429" fillOpacity="0.07"
        style={{ animation: `${id}pulse 5s ease-in-out infinite 1s` }}
      />

      {/* ══ LAYER 3: Outer rotating ring of dots ══ */}
      <g style={{
        animation: spin ? `${id}ring 12s linear infinite` : `${id}ring 40s linear infinite`,
        transformOrigin: "100px 100px",
      }}>
        {Array.from({ length: 24 }, (_, i) => {
          const p = pt(96, i * 15);
          return (
            <circle key={`or${i}`} cx={p.x} cy={p.y}
              r={i % 3 === 0 ? 1.4 : 0.7}
              fill={i % 6 === 0 ? "#f0b429" : "#6080cc"}
              opacity={i % 3 === 0 ? 0.7 : 0.3}
            />
          );
        })}
      </g>

      {/* Counter-rotating inner ring */}
      <g style={{
        animation: `${id}ringR ${spin ? "20s" : "60s"} linear infinite`,
        transformOrigin: "100px 100px",
      }}>
        {Array.from({ length: 16 }, (_, i) => {
          const p = pt(86, i * 22.5 + 11);
          return (
            <circle key={`ir${i}`} cx={p.x} cy={p.y}
              r={0.6} fill="#a0c8ff" opacity="0.25"
            />
          );
        })}
      </g>

      {/* ══ LAYER 4: THE GRAND C ══ */}

      {/* Blue corona glow (widest, softest) */}
      <path
        d={`M ${cStart.x.toFixed(1)} ${cStart.y.toFixed(1)} A 80 80 0 1 0 ${cEnd.x.toFixed(1)} ${cEnd.y.toFixed(1)}`}
        stroke="#4080ff" strokeWidth="36" strokeLinecap="round" fill="none"
        opacity="0.18" filter={`url(#${id}soft)`}
        style={{ animation: `${id}pulse 5s ease-in-out infinite` }}
      />

      {/* Gold aura */}
      <path
        d={`M ${cStart.x.toFixed(1)} ${cStart.y.toFixed(1)} A 80 80 0 1 0 ${cEnd.x.toFixed(1)} ${cEnd.y.toFixed(1)}`}
        stroke="#f0b429" strokeWidth="24" strokeLinecap="round" fill="none"
        opacity="0.22" filter={`url(#${id}soft)`}
        style={{ animation: `${id}pulse 5s ease-in-out infinite 0.6s` }}
      />

      {/* Main C stroke — gold gradient, glowing */}
      <path
        d={`M ${cStart.x.toFixed(1)} ${cStart.y.toFixed(1)} A 80 80 0 1 0 ${cEnd.x.toFixed(1)} ${cEnd.y.toFixed(1)}`}
        stroke={`url(#${id}gold)`} strokeWidth="16" strokeLinecap="round" fill="none"
        filter={`url(#${id}cGlow)`}
      />

      {/* Sharp inner highlight line */}
      <path
        d={`M ${cStart.x.toFixed(1)} ${cStart.y.toFixed(1)} A 80 80 0 1 0 ${cEnd.x.toFixed(1)} ${cEnd.y.toFixed(1)}`}
        stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none"
        opacity="0.3"
      />

      {/* ══ LAYER 5: Film sprocket holes along the C ══ */}
      {filmHoles.map((h, i) => (
        <g key={`fh${i}`}>
          {/* Outer edge holes */}
          <rect
            x={h.outer.x - 2.2} y={h.outer.y - 1.8}
            width={4.4} height={3.6} rx={1}
            fill="#07091a" stroke="#f0b429" strokeWidth="0.4" strokeOpacity="0.5"
            transform={`rotate(${h.α}, ${h.outer.x}, ${h.outer.y})`}
          />
          {/* Inner edge holes */}
          <rect
            x={h.inner.x - 2.2} y={h.inner.y - 1.8}
            width={4.4} height={3.6} rx={1}
            fill="#07091a" stroke="#f0b429" strokeWidth="0.4" strokeOpacity="0.5"
            transform={`rotate(${h.α}, ${h.inner.x}, ${h.inner.y})`}
          />
        </g>
      ))}

      {/* ══ LAYER 6: Sparkle stars ══ */}
      {stars.map((s, i) => (
        <g key={`sp${i}`}
          style={{
            animation: `${id}twinkle${i%3} ${1.8+i*0.4}s ease-in-out infinite ${s.delay}s`,
            transformOrigin: `${s.x}px ${s.y}px`,
          }}>
          {/* Soft bloom behind star */}
          <circle cx={s.x} cy={s.y} r={s.R * 0.9}
            fill={s.color} opacity="0.25"
            filter={`url(#${id}sGlow)`} />
          {/* Star mark */}
          <path d={sparkPath(s.x, s.y, s.R)} fill={s.color}
            filter={`url(#${id}sGlow)`} />
          {/* Tiny bright centre */}
          <circle cx={s.x} cy={s.y} r={s.R * 0.12} fill="white" opacity="0.9" />
        </g>
      ))}

      {/* ══ LAYER 7: Lens flare dots along the C ══ */}
      {[80, 115, 155, 200, 245, 280].map((α, i) => {
        const p = pt(80, α);
        return (
          <circle key={`lf${i}`} cx={p.x} cy={p.y}
            r={[2, 1.4, 1, 1.4, 1, 1.8][i]}
            fill="white"
            opacity={[0.65, 0.45, 0.3, 0.45, 0.3, 0.55][i]}
          />
        );
      })}

      {/* ══ LAYER 8: Central gemstone ══ */}
      {/* Outer glow */}
      <circle cx="100" cy="100" r="22" fill="#f0b429" opacity="0.12"
        filter={`url(#${id}soft)`} />
      {/* Ring */}
      <circle cx="100" cy="100" r="16" fill="none"
        stroke="#f0b429" strokeWidth="1.2" opacity="0.5" />
      {/* Gem body */}
      <circle cx="100" cy="100" r="11" fill={`url(#${id}gem)`}
        style={{ animation: `${id}gemPulse 3s ease-in-out infinite` }}
      />
      {/* Diamond facet lines */}
      <line x1="100" y1="89" x2="100" y2="111" stroke="white" strokeWidth="0.8" opacity="0.25" />
      <line x1="89" y1="100" x2="111" y2="100" stroke="white" strokeWidth="0.8" opacity="0.25" />
      <line x1="92" y1="92" x2="108" y2="108" stroke="white" strokeWidth="0.5" opacity="0.15" />
      <line x1="108" y1="92" x2="92" y2="108" stroke="white" strokeWidth="0.5" opacity="0.15" />
      {/* Gem highlight spot */}
      <ellipse cx="96" cy="96" rx="3.5" ry="2.5" fill="white" opacity="0.6"
        transform="rotate(-30, 96, 96)" />
      {/* Bright centre point */}
      <circle cx="100" cy="100" r="3.5" fill="#fffbea" opacity="0.95" />
      <circle cx="100" cy="100" r="1.5" fill="white" />
    </svg>
  );
}

// ─── Language Toggle ──────────────────────────────────────────────────────────

function LangToggle({ small = false }: { small?: boolean }) {
  const { lang, setLang, t } = useLang();
  return (
    <button
      onClick={() => setLang(lang === "en" ? "te" : "en")}
      className={`flex items-center gap-1.5 rounded-lg border border-border bg-secondary hover:border-primary/40 transition-colors ${small ? "px-2 py-1" : "px-3 py-2"}`}
    >
      <Globe className={small ? "w-3 h-3 text-primary" : "w-4 h-4 text-primary"} />
      <span className={`font-semibold text-foreground ${small ? "text-[10px]" : "text-xs"}`}>
        {lang === "en" ? t.telugu : t.english}
      </span>
    </button>
  );
}

// ─── Badges ───────────────────────────────────────────────────────────────────

function QualityBadge({ quality }: { quality: Quality }) {
  return (
    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wider ${
      quality === "HD"
        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
        : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
    }`}>{quality}</span>
  );
}

function CategoryBadge({ category }: { category: Category }) {
  const { t } = useLang();
  return (
    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded tracking-wide ${
      category === "Family" ? "bg-amber-500/15 text-amber-400" : "bg-purple-500/15 text-purple-400"
    }`}>{category === "Family" ? t.family : t.kids}</span>
  );
}

// ─── Star Rating ──────────────────────────────────────────────────────────────

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          onClick={() => onChange?.(s)}
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          className="transition-transform active:scale-90"
          disabled={!onChange}
        >
          <Star
            className={`w-6 h-6 transition-colors ${
              s <= (hover || value)
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent text-muted-foreground/40"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

// ─── Movie Card ───────────────────────────────────────────────────────────────

function MovieCard({
  movie, isDownloaded, isFavorite, isWatchLater, isNew,
  onToggleFavorite, onToggleWatchLater, onClick,
}: {
  movie: Movie; isDownloaded: boolean; isFavorite: boolean; isWatchLater: boolean; isNew?: boolean;
  onToggleFavorite: () => void; onToggleWatchLater: () => void; onClick: () => void;
}) {
  return (
    <div className="rounded-lg overflow-hidden bg-card border border-border cursor-pointer group active:scale-[0.97] transition-transform relative">
      {/* Poster */}
      <div className="relative aspect-[2/3] bg-muted" onClick={onClick}>
        <img src={movie.poster} alt={movie.title}
          className="w-full h-full object-cover group-hover:opacity-90 transition-opacity" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-transparent" />

        <div className="absolute top-2 left-2 flex gap-1">
          <QualityBadge quality={movie.quality} />
          {isNew && <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm shadow-red-500/30 animate-pulse">NEW</span>}
        </div>

        {movie.rating && (
          <div className="absolute top-2 right-2 flex items-center gap-0.5 bg-black/60 backdrop-blur-sm rounded px-1.5 py-0.5">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
            <span className="text-[10px] text-amber-400 font-semibold">{movie.rating}</span>
          </div>
        )}

        {isDownloaded && (
          <div className="absolute top-8 right-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 drop-shadow" />
          </div>
        )}

        <div className="absolute bottom-2 left-2 right-2" onClick={onClick}>
          <p className="text-white text-xs font-semibold leading-tight line-clamp-2 font-['Rajdhani']">{movie.title}</p>
          <div className="flex items-center gap-1 mt-1">
            <CategoryBadge category={movie.category} />
            {movie.genre && (
              <span className="text-white/40 text-[9px]">{movie.genre}</span>
            )}
            <span className="text-white/40 text-[10px] ml-auto">{movie.year}</span>
          </div>
        </div>
      </div>

      {/* Action strip */}
      <div className="flex items-center justify-between px-2 py-1.5 bg-card border-t border-border/50">
        <span className="text-[10px] text-muted-foreground">{timeAgo(movie.uploadedAt)}</span>
        <div className="flex gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors ${
              isFavorite ? "text-red-400" : "text-muted-foreground hover:text-red-400"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFavorite ? "fill-red-400" : ""}`} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onToggleWatchLater(); }}
            className={`w-6 h-6 flex items-center justify-center rounded transition-colors ${
              isWatchLater ? "text-primary" : "text-muted-foreground hover:text-primary"
            }`}
          >
            {isWatchLater
              ? <BookmarkCheck className="w-3.5 h-3.5 fill-primary/20" />
              : <Bookmark className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Movie Bottom Sheet ───────────────────────────────────────────────────────

function MovieBottomSheet({ movie, isDownloaded, isFavorite, isWatchLater, userRating,
  onClose, onDownload, onToggleFavorite, onToggleWatchLater, onRate }: {
  movie: Movie; isDownloaded: boolean; isFavorite: boolean; isWatchLater: boolean; userRating: number;
  onClose: () => void; onDownload: () => void;
  onToggleFavorite: () => void; onToggleWatchLater: () => void; onRate: (v: number) => void;
}) {
  const { t } = useLang();
  const sheetRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    requestAnimationFrame(() => { el.style.transform = "translateY(0)"; });
  }, []);


  const handleDownload = () => {
    onDownload();
    const a = document.createElement("a");
    a.href = movie.videoUrl; a.target = "_blank"; a.rel = "noopener noreferrer"; a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={sheetRef}
        className="relative bg-[#111118] rounded-t-2xl border-t border-border max-h-[92vh] overflow-y-auto max-w-[430px] w-full mx-auto"
        style={{ transform: "translateY(100%)", transition: "transform 0.3s cubic-bezier(0.34,1.56,0.64,1)" }}
      >
        <div className="sticky top-0 flex justify-center pt-3 pb-1 bg-[#111118] z-10">
          <div className="w-10 h-1 bg-border rounded-full" />
        </div>

        <div className="px-4 pb-8">
          {/* Hero */}
          <div className="flex gap-4 mb-4">
            <div className="w-28 flex-shrink-0 rounded-lg overflow-hidden aspect-[2/3] bg-muted">
              <img src={movie.poster} alt={movie.title} className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 pt-1 min-w-0">
              <h2 className="font-['Rajdhani'] font-bold text-xl text-foreground leading-tight">{movie.title}</h2>
              {movie.teluguTitle && <p className="text-muted-foreground text-sm mt-0.5">{movie.teluguTitle}</p>}
              {movie.actor && <p className="text-muted-foreground/70 text-xs mt-1">🎬 {movie.actor}</p>}
              <div className="flex flex-wrap gap-1.5 mt-2">
                <QualityBadge quality={movie.quality} />
                <CategoryBadge category={movie.category} />
                {movie.genre && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{movie.genre}</span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                {movie.rating && (
                  <div className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="text-amber-400 text-sm font-semibold">{movie.rating}</span>
                  </div>
                )}
                <span className="text-muted-foreground text-sm">{movie.year}</span>
                {movie.duration && (
                  <div className="flex items-center gap-1 text-muted-foreground text-sm">
                    <Clock className="w-3 h-3" />{movie.duration}
                  </div>
                )}
              </div>

              {/* Quick actions */}
              <div className="flex gap-2 mt-3">
                <button
                  onClick={onToggleFavorite}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                    isFavorite ? "bg-red-500/15 text-red-400 border-red-500/30" : "bg-secondary text-muted-foreground border-border"
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isFavorite ? "fill-red-400" : ""}`} />
                  {isFavorite ? "Saved" : "Favourite"}
                </button>
                <button
                  onClick={onToggleWatchLater}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                    isWatchLater ? "bg-primary/15 text-primary border-primary/30" : "bg-secondary text-muted-foreground border-border"
                  }`}
                >
                  {isWatchLater ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  {isWatchLater ? "Saved" : "Watch Later"}
                </button>
              </div>
            </div>
          </div>

          {/* Rating */}
          <div className="bg-secondary/50 border border-border rounded-xl p-3 mb-4">
            <p className="text-xs text-muted-foreground mb-2 font-medium">{t.rateThis}</p>
            <StarRating value={userRating} onChange={onRate} />
          </div>

          {/* Download */}
          {movie.downloadable !== false && (
            <button
              onClick={handleDownload}
              className={`w-full rounded-xl py-4 flex items-center justify-center gap-2.5 font-['Rajdhani'] font-bold text-lg tracking-wide active:opacity-80 transition-opacity ${
                isDownloaded
                  ? "bg-emerald-600/15 text-emerald-400 border border-emerald-500/30"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              <Download className="w-5 h-5" />
              {isDownloaded ? t.downloadedAgain : t.downloadMovie}
            </button>
          )}

          <p className="text-center text-muted-foreground text-xs mt-3">
            {t.addedAgo} {timeAgo(movie.uploadedAt)} · {t.noAds}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Request Modal ────────────────────────────────────────────────────────────

function RequestModal({ user, onSubmit, onClose }: {
  user: User; onSubmit: (name: string, by: string) => void; onClose: () => void;
}) {
  const { t } = useLang();
  const [movieName, setMovieName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const handleSubmit = () => {
    if (!movieName.trim()) return;
    onSubmit(movieName.trim(), user.name);
    setSubmitted(true);
    setTimeout(onClose, 1800);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-[#111118] rounded-t-2xl border-t border-border w-full max-w-[430px] px-5 pb-10 pt-4 animate-in slide-in-from-bottom-4 duration-300">
        <div className="flex justify-center mb-4"><div className="w-10 h-1 bg-border rounded-full" /></div>
        {submitted ? (
          <div className="text-center py-8">
            <div className="w-14 h-14 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
              <Check className="w-7 h-7 text-emerald-400" />
            </div>
            <p className="text-foreground font-['Rajdhani'] font-bold text-xl">{t.requestSent}</p>
            <p className="text-muted-foreground text-sm mt-1">{t.adminWillAdd}</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-['Rajdhani'] font-bold text-xl text-foreground">{t.requestAMovie}</h3>
                <p className="text-muted-foreground text-sm">{t.tellUs}</p>
              </div>
              <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1"><X className="w-5 h-5" /></button>
            </div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">{t.movieNameLabel}</label>
            <input
              autoFocus value={movieName}
              onChange={(e) => setMovieName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              placeholder={t.moviePlaceholder}
              className="w-full bg-secondary border border-border rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary text-sm mb-2"
            />
            <p className="text-muted-foreground text-xs mb-5">
              {t.requestingAs}: <span className="text-primary font-semibold">{user.name}</span>
            </p>
            <button onClick={handleSubmit} disabled={!movieName.trim()}
              className="w-full bg-primary text-primary-foreground rounded-xl py-3.5 font-['Rajdhani'] font-bold text-lg tracking-wide disabled:opacity-40 active:opacity-80 transition-opacity">
              {t.submitRequest}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Login Screen ─────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }: { onLogin: (user: User) => void }) {
  const { lang, t } = useLang();
  const [familyName, setFamilyName] = useState("");
  const [adminPwd, setAdminPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [familyError, setFamilyError] = useState("");
  const [adminError, setAdminError] = useState("");
  const [tab, setTab] = useState<"family" | "admin">("family");

  const handleFamilyLogin = () => {
    const name = familyName.trim();
    if (!name) { setFamilyError(t.nameRequired); return; }
    if (!isNGRKMember(name)) { setFamilyError(t.ngrkError); return; }
    onLogin({ name, role: "family" });
  };
  const handleAdminLogin = () => {
    if (adminPwd !== ADMIN_PASSWORD) { setAdminError(t.wrongPassword); return; }
    onLogin({ name: "Admin", role: "admin" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-5 overflow-y-auto">
      <div className="fixed top-4 right-4 z-10"><LangToggle /></div>

      {/* ── Magic Logo Hero ── */}
      <div className="mb-5 text-center">

        {/* Magic SVG logo — large and centred */}
        <div className="flex justify-center mb-2">
          <ChitramLogo size={110} spin={false} />
        </div>

        {/* App title with gold glow */}
        <h1 className="font-['Rajdhani'] font-bold text-5xl text-foreground tracking-[0.18em] mb-1"
          style={{ textShadow: "0 0 24px rgba(240,180,41,0.5), 0 2px 8px rgba(0,0,0,0.8)" }}>
          {lang === "en" ? "CHITRAM" : "చిత్రం"}
        </h1>

        {/* NGRK family badge */}
        <div className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/25 rounded-full px-4 py-1.5 mb-2">
          <Sparkles className="w-3 h-3 text-primary" />
          <span className="text-primary font-bold text-xs tracking-[0.2em] font-['Rajdhani']">NGRK</span>
          <span className="text-primary/40 text-xs">·</span>
          <span className="text-primary/70 text-[11px] font-medium">{t.ngrkOnly}</span>
        </div>
        <p className="text-muted-foreground text-[11px] tracking-wide">{t.ngrkSub}</p>

        {/* Family photo — small avatar with glow ring */}
        <div className="flex justify-center mt-3">
          <div className="relative">
            <div className="absolute inset-0 rounded-full"
              style={{ boxShadow: "0 0 16px 4px rgba(240,180,41,0.35)", borderRadius: "50%" }} />
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-primary/70">
              <img src={familyPhoto} alt="NGRK Family" className="w-full h-full object-cover" />
            </div>
            {/* Gold sparkle on photo */}
            <div className="absolute -top-1 -right-1 w-4 h-4 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
            </div>
          </div>
        </div>
      </div>

      <div className="w-full max-w-sm bg-secondary rounded-xl p-1 flex mb-5">
        {(["family", "admin"] as const).map((tp) => (
          <button key={tp} onClick={() => setTab(tp)}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
              tab === tp ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground"
            }`}>
            {tp === "family" ? t.familyLogin : t.admin}
          </button>
        ))}
      </div>

      {tab === "family" ? (
        <div className="w-full max-w-sm">
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-amber-500/15 rounded-xl flex items-center justify-center">
                <Users className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h2 className="font-['Rajdhani'] font-bold text-lg text-foreground">{t.ngrkFamilyLogin}</h2>
                <p className="text-muted-foreground text-xs">{t.enterFullName}</p>
              </div>
            </div>

            {/* Family member chips grouped by family */}
            <div className="space-y-2.5 mb-4">
              {NGRK_FAMILIES.map((fam) => (
                <div key={fam.surname}>
                  <p className={`text-[9px] font-bold uppercase tracking-widest mb-1.5 ${
                    fam.color === "amber" ? "text-amber-500" : fam.color === "emerald" ? "text-emerald-500"
                    : fam.color === "blue" ? "text-blue-500" : "text-purple-500"
                  }`}>{fam.surname}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {fam.members.map((member) => (
                      <button key={member}
                        onClick={() => { setFamilyName(member); setFamilyError(""); }}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all active:scale-95 font-['Rajdhani'] ${
                          familyName.toLowerCase() === member.toLowerCase()
                            ? FAMILY_COLOR[fam.color] + " border"
                            : "bg-secondary text-muted-foreground border-border hover:border-primary/30 hover:text-foreground"
                        }`}>
                        {member}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">{t.yourFullName}</label>
            <input
              value={familyName}
              onChange={(e) => { setFamilyName(e.target.value); setFamilyError(""); }}
              onKeyDown={(e) => e.key === "Enter" && handleFamilyLogin()}
              placeholder={t.namePlaceholder}
              className="w-full bg-secondary border border-border rounded-lg px-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary text-sm mb-2"
            />
            {familyError && (
              <div className="bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2 mb-3">
                <p className="text-red-400 text-xs">{familyError}</p>
              </div>
            )}
            <p className="text-muted-foreground text-[11px] mb-4 leading-relaxed">{t.nameSaved}</p>
            <button onClick={handleFamilyLogin}
              className="w-full bg-primary text-primary-foreground rounded-xl py-3.5 font-['Rajdhani'] font-bold text-lg tracking-wide hover:opacity-90 active:opacity-80 transition-opacity">
              {t.enterApp}
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-sm">
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-red-500/15 rounded-xl flex items-center justify-center">
                <Settings className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h2 className="font-['Rajdhani'] font-bold text-lg text-foreground">{t.adminAccess}</h2>
                <p className="text-muted-foreground text-xs">{t.contentMgmt}</p>
              </div>
            </div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block">{t.password}</label>
            <div className="relative mb-2">
              <input
                type={showPwd ? "text" : "password"} value={adminPwd}
                onChange={(e) => { setAdminPwd(e.target.value); setAdminError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleAdminLogin()}
                placeholder={t.enterPassword}
                className="w-full bg-secondary border border-border rounded-lg px-4 py-3 pr-11 text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary text-sm"
              />
              <button onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {adminError && <p className="text-destructive text-xs mb-3">{adminError}</p>}
            <button onClick={handleAdminLogin}
              className="w-full bg-red-600 text-white rounded-xl py-3.5 font-['Rajdhani'] font-bold text-lg tracking-wide mt-2 hover:opacity-90 active:opacity-80 transition-opacity">
              {t.adminLogin}
            </button>
          </div>
        </div>
      )}
      <p className="text-muted-foreground text-xs mt-6 text-center">{t.footer}</p>
    </div>
  );
}

// ─── Home Screen ──────────────────────────────────────────────────────────────

function HomeScreen({ user, movies, requests, downloadedIds, favoriteIds, watchLaterIds, ratings,
  onRequest, onDownload, onToggleFavorite, onToggleWatchLater, onRate, onLogout }: {
  user: User; movies: Movie[]; requests: MovieRequest[];
  downloadedIds: string[]; favoriteIds: string[]; watchLaterIds: string[];
  ratings: Record<string, number>;
  onRequest: (name: string, by: string) => void;
  onDownload: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleWatchLater: (id: string) => void;
  onRate: (id: string, v: number) => void;
  onLogout: () => void;
}) {
  const { t } = useLang();
  const [activeTab, setActiveTab] = useState<MainTab>("ALL");
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("Family");
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [showRequest, setShowRequest] = useState(false);
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [genreFilter, setGenreFilter] = useState<Genre | "">("");
  const [showGenreFilter, setShowGenreFilter] = useState(false);

  // New movies since last visit (for notification badge)
  const [lastVisit] = useState(() => Number(localStorage.getItem(LS_LASTVISIT) || Date.now() - 86400000 * 7));
  const newCount = movies.filter((m) => m.uploadedAt > lastVisit).length;
  
  useEffect(() => {
    // Update lastVisit after 5 seconds so they have time to see the NEW badges
    const timer = setTimeout(() => localStorage.setItem(LS_LASTVISIT, String(Date.now())), 5000);
    return () => clearTimeout(timer);
  }, []);

  const filtered = movies
    .filter((m) => {
      if (search) return (
        m.title.toLowerCase().includes(search.toLowerCase()) ||
        (m.teluguTitle || "").toLowerCase().includes(search.toLowerCase()) ||
        (m.actor || "").toLowerCase().includes(search.toLowerCase()) ||
        (m.genre || "").toLowerCase().includes(search.toLowerCase())
      );
      if (genreFilter && m.genre !== genreFilter) return false;
      if (activeTab === "ALL") return true;
      if (activeTab === "DOWNLOADED") return downloadedIds.includes(m.id);
      if (activeTab === "FAVORITES") return favoriteIds.includes(m.id);
      if (activeTab === "LATER") return watchLaterIds.includes(m.id);
      if (activeTab !== m.quality) return false;
      return m.category === activeSubTab;
    })
    .sort((a, b) => b.uploadedAt - a.uploadedAt);

  // Group ALL tab by day
  const grouped: { label: string; movies: Movie[] }[] = [];
  if (activeTab === "ALL" && !search && !genreFilter) {
    const seen = new Set<string>();
    filtered.forEach((m) => {
      const lbl = dayLabel(m.uploadedAt, t);
      if (!seen.has(lbl)) { seen.add(lbl); grouped.push({ label: lbl, movies: [] }); }
      grouped.find((g) => g.label === lbl)!.movies.push(m);
    });
  }

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const downloadedCount = downloadedIds.filter((id) => movies.some((m) => m.id === id)).length;
  const favCount = favoriteIds.filter((id) => movies.some((m) => m.id === id)).length;

  const tabs = [
    { id: "ALL" as MainTab, label: "ALL" },
    { id: "HD" as MainTab, label: "HD" },
    { id: "DVD" as MainTab, label: "DVD" },
    { id: "DOWNLOADED" as MainTab, label: t.downloaded, badge: downloadedCount > 0 ? downloadedCount : undefined },
    { id: "FAVORITES" as MainTab, label: "❤️", badge: favCount > 0 ? favCount : undefined },
    { id: "LATER" as MainTab, label: "🔖" },
  ];

  function emptyMsg() {
    if (activeTab === "DOWNLOADED") return { title: t.noDownloads, sub: t.noDownloadsSub };
    if (activeTab === "FAVORITES") return { title: t.noFavorites, sub: t.noFavoritesSub };
    if (activeTab === "LATER") return { title: t.noWatchLater, sub: t.noWatchLaterSub };
    return { title: movies.length === 0 ? t.noMoviesYet : t.noMoviesSection, sub: "" };
  }

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-[430px] mx-auto">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between px-3 py-2.5">
          <div className="flex items-center gap-2">
            <ChitramLogo size={30} />
            <div className="flex flex-col leading-none">
              <span className="font-['Rajdhani'] font-bold text-xl text-foreground tracking-[0.12em]">CHITRAM</span>
              <span className="text-[9px] text-primary/60 tracking-[0.1em] font-['Rajdhani'] font-bold">{t.ngrkFamilies}</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <LangToggle small />
            {/* Notification bell */}
            <div className="relative">
              <button className="w-8 h-8 flex items-center justify-center text-muted-foreground rounded-lg hover:bg-secondary transition-colors">
                <Bell className="w-4 h-4" />
              </button>
              {newCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
                  {newCount}
                </span>
              )}
            </div>
            <button onClick={() => { setShowSearch(!showSearch); setSearch(""); }}
              className="w-8 h-8 flex items-center justify-center text-muted-foreground rounded-lg hover:bg-secondary transition-colors">
              <Search className="w-4 h-4" />
            </button>
            <div className="w-7 h-7 bg-primary/15 border border-primary/20 rounded-full flex items-center justify-center">
              <span className="text-primary font-bold text-xs">{user.name[0].toUpperCase()}</span>
            </div>
            <button onClick={onLogout}
              className="w-8 h-8 flex items-center justify-center text-muted-foreground rounded-lg hover:bg-secondary transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showSearch && (
          <div className="px-3 pb-3 flex gap-2">
            <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="flex-1 bg-secondary border border-border rounded-lg px-4 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary" />
            <button onClick={() => { setShowSearch(false); setSearch(""); }} className="text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Main Tabs */}
        {!showSearch && (
          <div className="flex border-t border-border overflow-x-auto scrollbar-none">
            {tabs.map((tab) => (
              <button key={tab.id} onClick={() => { setActiveTab(tab.id); setSearch(""); setGenreFilter(""); }}
                className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-3 text-sm font-bold font-['Rajdhani'] tracking-wider transition-colors relative whitespace-nowrap ${
                  activeTab === tab.id ? "text-primary" : "text-muted-foreground"
                }`}>
                {tab.label}
                {tab.badge !== undefined && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 rounded-full px-1.5 py-0.5 font-bold leading-none">
                    {tab.badge}
                  </span>
                )}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary rounded-full" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Sub Tabs + Genre Filter */}
        {(activeTab === "HD" || activeTab === "DVD") && !showSearch && (
          <div className="border-t border-border">
            <div className="flex gap-2 px-3 py-2">
              {(["Family", "Kids"] as SubTab[]).map((sub) => (
                <button key={sub} onClick={() => setActiveSubTab(sub)}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                    activeSubTab === sub
                      ? sub === "Family" ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                        : "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                      : "bg-secondary text-muted-foreground border border-transparent"
                  }`}>
                  {sub === "Family" ? `👨‍👩‍👧 ${t.family}` : `🧒 ${t.kids}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Genre Filter Strip */}
        {!showSearch && (
          <div className="border-t border-border px-3 py-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
            <Filter className="w-3 h-3 text-muted-foreground flex-shrink-0" />
            <button
              onClick={() => setGenreFilter("")}
              className={`flex-shrink-0 text-[10px] font-semibold px-2.5 py-1 rounded-full border transition-colors ${
                genreFilter === "" ? "bg-primary/20 text-primary border-primary/30" : "bg-secondary text-muted-foreground border-border"
              }`}
            >All</button>
            {GENRES.map((g) => (
              <button key={g} onClick={() => setGenreFilter(genreFilter === g ? "" : g)}
                className={`flex-shrink-0 text-[10px] font-semibold px-2.5 py-1 rounded-full border transition-colors whitespace-nowrap ${
                  genreFilter === g ? "bg-primary/20 text-primary border-primary/30" : "bg-secondary text-muted-foreground border-border hover:border-primary/30"
                }`}>
                {g}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Content */}
      <main className="flex-1 px-3 py-3 pb-24">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-muted-foreground text-xs uppercase tracking-wider">
            {search ? `${t.resultsFor} "${search}"`
              : activeTab === "ALL" ? t.allMovies
              : activeTab === "DOWNLOADED" ? t.downloaded
              : activeTab === "FAVORITES" ? t.favorites
              : activeTab === "LATER" ? t.watchLater
              : `${activeTab} · ${activeSubTab === "Family" ? t.family : t.kids}`}
            <span className="ml-1.5 normal-case">({filtered.length})</span>
          </span>
          {activeTab === "ALL" && !search && (
            <span className="text-muted-foreground text-[10px] flex items-center gap-1">
              <Calendar className="w-3 h-3" /> {t.latestFirst}
            </span>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
            <Film className="w-12 h-12 text-muted-foreground/30" />
            <p className="text-muted-foreground text-sm font-medium">{emptyMsg().title}</p>
            {emptyMsg().sub && <p className="text-muted-foreground/60 text-xs">{emptyMsg().sub}</p>}
          </div>
        ) : activeTab === "ALL" && !search && !genreFilter && grouped.length > 0 ? (
          // Timeline view for ALL tab
          <div className="space-y-5">
            {grouped.map((group) => (
              <div key={group.label}>
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="text-xs font-bold text-primary/80 uppercase tracking-widest font-['Rajdhani']">{group.label}</span>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-[10px] text-muted-foreground">{group.movies.length} film{group.movies.length !== 1 ? "s" : ""}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {group.movies.map((movie) => (
                    <MovieCard key={movie.id} movie={movie}
                      isDownloaded={downloadedIds.includes(movie.id)}
                      isFavorite={favoriteIds.includes(movie.id)}
                      isWatchLater={watchLaterIds.includes(movie.id)}
                      isNew={movie.uploadedAt > lastVisit}
                      onToggleFavorite={() => onToggleFavorite(movie.id)}
                      onToggleWatchLater={() => onToggleWatchLater(movie.id)}
                      onClick={() => setSelectedMovie(movie)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {filtered.map((movie) => (
              <MovieCard key={movie.id} movie={movie}
                isDownloaded={downloadedIds.includes(movie.id)}
                isFavorite={favoriteIds.includes(movie.id)}
                isWatchLater={watchLaterIds.includes(movie.id)}
                isNew={movie.uploadedAt > lastVisit}
                onToggleFavorite={() => onToggleFavorite(movie.id)}
                onToggleWatchLater={() => onToggleWatchLater(movie.id)}
                onClick={() => setSelectedMovie(movie)}
              />
            ))}
          </div>
        )}
      </main>

      {/* FAB */}
      <button onClick={() => setShowRequest(true)}
        className="fixed bottom-6 right-4 bg-primary text-primary-foreground rounded-2xl px-4 py-3 flex items-center gap-2 shadow-lg shadow-primary/25 font-['Rajdhani'] font-bold text-sm tracking-wide z-20 active:scale-95 transition-transform">
        <MessageSquare className="w-4 h-4" />
        {t.requestMovie}
        {pendingCount > 0 && (
          <span className="bg-primary-foreground text-primary text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
            {pendingCount}
          </span>
        )}
      </button>

      {selectedMovie && (
        <MovieBottomSheet
          movie={selectedMovie}
          isDownloaded={downloadedIds.includes(selectedMovie.id)}
          isFavorite={favoriteIds.includes(selectedMovie.id)}
          isWatchLater={watchLaterIds.includes(selectedMovie.id)}
          userRating={ratings[selectedMovie.id] || 0}
          onClose={() => setSelectedMovie(null)}
          onDownload={() => onDownload(selectedMovie.id)}
          onToggleFavorite={() => onToggleFavorite(selectedMovie.id)}
          onToggleWatchLater={() => onToggleWatchLater(selectedMovie.id)}
          onRate={(v) => onRate(selectedMovie.id, v)}
        />
      )}
      {showRequest && <RequestModal user={user} onSubmit={onRequest} onClose={() => setShowRequest(false)} />}
    </div>
  );
}

// ─── Admin Panel ──────────────────────────────────────────────────────────────

function AdminPanel({ movies, requests, downloadedIds, favoriteIds, onAddMovie, onDeleteMovie, onFulfillRequest, onLogout }: {
  movies: Movie[]; requests: MovieRequest[]; downloadedIds: string[]; favoriteIds: string[];
  onAddMovie: (m: Movie) => void; onDeleteMovie: (id: string) => void;
  onFulfillRequest: (id: string) => void; onLogout: () => void;
}) {
  const { t } = useLang();
  const [tab, setTab] = useState<AdminTab>("movies");

  // Each "slot" is one movie-entry card. Starts with one blank card.
  const blankSlot = () => ({
    id: uid(),
    title: "", teluguTitle: "", actor: "",
    genre: "" as Genre | "",
    year: new Date().getFullYear().toString(),
    poster: "", quality: "HD" as Quality,
    category: "Family" as Category,
    videoUrl: "", duration: "",
    rating: "", downloadable: true,
    releaseDate: "",
    posted: false,
  });

  const [slots, setSlots] = useState([blankSlot()]);

  const updateSlot = (slotId: string, patch: Partial<ReturnType<typeof blankSlot>>) =>
    setSlots(prev => prev.map(s => s.id === slotId ? { ...s, ...patch } : s));

  const handleAdd = (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot || !slot.title.trim() || !slot.videoUrl.trim()) return;
    onAddMovie({
      id: uid(),
      title: slot.title.trim(),
      teluguTitle: slot.teluguTitle.trim() || undefined,
      actor: slot.actor.trim() || undefined,
      genre: (slot.genre || undefined) as Genre | undefined,
      year: parseInt(slot.year) || new Date().getFullYear(),
      poster: slot.poster.trim() || "",
      quality: slot.quality,
      category: slot.category,
      videoUrl: slot.videoUrl.trim(),
      uploadedAt: Date.now(),
      duration: slot.duration.trim() || undefined,
      rating: slot.rating.trim() || undefined,
      downloadable: slot.downloadable,
      releaseDate: slot.releaseDate.trim() || undefined,
    });
    // Mark posted, then after 2s replace with fresh card
    setSlots(prev => prev.map(s => s.id === slotId ? { ...s, posted: true } : s));
    setTimeout(() => {
      setSlots(prev => [
        ...prev.filter(s => s.id !== slotId),
        blankSlot(),
      ]);
    }, 1800);
  };

  const removeSlot = (slotId: string) => {
    setSlots(prev => prev.length > 1 ? prev.filter(s => s.id !== slotId) : [blankSlot()]);
  };

  const handleImageUpload = (slotId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const MAX_WIDTH = 400;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/webp", 0.7);
        updateSlot(slotId, { poster: dataUrl });
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleTranslateTelugu = async (slotId: string, text: string) => {
    if (!text.trim()) return;
    try {
      const res = await fetch(`https://inputtools.google.com/request?text=${encodeURIComponent(text)}&itc=te-t-i0-und&num=1`);
      const data = await res.json();
      if (data[0] === "SUCCESS") {
        const translated = data[1][0][1][0];
        updateSlot(slotId, { teluguTitle: translated });
      }
    } catch (err) {
      console.error(err);
    }
  };


  const pendingRequests = requests.filter((r) => r.status === "pending");
  const thisWeek = movies.filter((m) => Date.now() - m.uploadedAt < 7 * 86400000).length;

  // Favourite counts per movie
  const favMap: Record<string, number> = {};
  favoriteIds.forEach((id) => { favMap[id] = (favMap[id] || 0) + 1; });

  const adminTabs: { id: AdminTab; label: string; badge?: number }[] = [
    { id: "add", label: t.postMovie },
    { id: "movies", label: `${t.library} (${movies.length})` },
    { id: "requests", label: t.requests, badge: pendingRequests.length > 0 ? pendingRequests.length : undefined },
    { id: "analytics", label: t.analytics },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-[430px] mx-auto">
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <ChitramLogo size={28} />
            <div className="flex items-baseline gap-1.5">
              <span className="font-['Rajdhani'] font-bold text-lg text-foreground tracking-wider">Admin Panel</span>
              <span className="text-muted-foreground text-xs">CHITRAM</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LangToggle small />
            <button onClick={onLogout} className="flex items-center gap-1 text-muted-foreground hover:text-foreground text-xs px-2 py-1.5 rounded-lg hover:bg-secondary transition-colors">
              <LogOut className="w-3.5 h-3.5" /> {t.logout}
            </button>
          </div>
        </div>
        <div className="flex border-t border-border overflow-x-auto scrollbar-none">
          {adminTabs.map((at) => (
            <button key={at.id} onClick={() => setTab(at.id)}
              className={`flex-shrink-0 flex items-center justify-center gap-1 px-4 py-3 text-xs font-semibold transition-colors relative whitespace-nowrap ${
                tab === at.id ? "text-primary" : "text-muted-foreground"
              }`}>
              {at.label}
              {at.badge !== undefined && (
                <span className="bg-red-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
                  {at.badge}
                </span>
              )}
              {tab === at.id && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary rounded-full" />}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 px-4 py-4 pb-8">

        {/* ── Post Movie ── */}
        {tab === "add" && (
          <div className="space-y-4">
            {slots.map((slot, idx) => (
              <div key={slot.id} className="bg-card border border-border rounded-2xl overflow-hidden">

                {/* Card header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary/15 flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <span className="font-['Rajdhani'] font-bold text-sm text-foreground">
                      {slot.posted ? "Posted ✓" : `Movie ${idx + 1}`}
                    </span>
                  </div>
                  {!slot.posted && slots.length > 1 && (
                    <button onClick={() => removeSlot(slot.id)}
                      className="w-6 h-6 flex items-center justify-center rounded-full text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Success state */}
                {slot.posted ? (
                  <div className="flex items-center gap-3 px-4 py-6">
                    <div className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center">
                      <Check className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-emerald-400 font-semibold text-sm">{t.moviePosted}</p>
                      <p className="text-muted-foreground text-xs mt-0.5">New card loading...</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 space-y-3">

                    {/* ① Movie Title */}
                    <div>
                      <div className="flex justify-between items-end mb-1">
                        <label className="text-[10px] text-muted-foreground uppercase tracking-widest block">Movie Title *</label>
                        {slot.teluguTitle && <span className="text-[10px] text-amber-500 font-semibold">{slot.teluguTitle}</span>}
                      </div>
                      <input
                        value={slot.title}
                        onChange={e => updateSlot(slot.id, { title: e.target.value })}
                        onBlur={e => handleTranslateTelugu(slot.id, e.target.value)}
                        placeholder="e.g. Pushpa 2: The Rule"
                        className="w-full bg-secondary border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* ② Poster Image */}
                    <div>
                      <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">🖼 Upload Poster Image *</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => handleImageUpload(slot.id, e)}
                        className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/20 file:text-primary hover:file:bg-primary/30 focus:outline-none focus:border-primary"
                      />
                      {slot.poster && (
                        <div className="mt-2 relative inline-block">
                          <img src={slot.poster} alt="preview"
                            className="w-16 h-24 object-cover rounded-lg border border-border shadow-md"
                          />
                          <button onClick={() => updateSlot(slot.id, { poster: "" })} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-md">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* ③ Download / Stream Link */}
                    <div>
                      <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">⬇ Download / Stream Link *</label>
                      <input
                        value={slot.videoUrl}
                        onChange={e => updateSlot(slot.id, { videoUrl: e.target.value })}
                        placeholder="Google Drive / OneDrive / direct link"
                        className="w-full bg-secondary border border-primary/30 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* ④ Cast / Actor */}
                    <div>
                      <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">🎬 Cast (Lead Actor / Actress)</label>
                      <input
                        value={slot.actor}
                        onChange={e => updateSlot(slot.id, { actor: e.target.value })}
                        placeholder="e.g. Allu Arjun, Rashmika..."
                        className="w-full bg-secondary border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* ⑤ Release Date */}
                    <div>
                      <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">📅 Release Date</label>
                      <input
                        type="date"
                        value={slot.releaseDate}
                        onChange={e => updateSlot(slot.id, { releaseDate: e.target.value })}
                        className="w-full bg-secondary border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* Quality + Category row */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">Quality</label>
                        <div className="flex gap-1">
                          {(["HD", "DVD"] as Quality[]).map(q => (
                            <button key={q} onClick={() => updateSlot(slot.id, { quality: q })}
                              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                                slot.quality === q
                                  ? q === "HD" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                                    : "bg-blue-500/20 text-blue-400 border border-blue-500/40"
                                  : "bg-secondary text-muted-foreground border border-border"
                              }`}>{q}</button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">Section</label>
                        <div className="flex gap-1">
                          {(["Family", "Kids"] as Category[]).map(c => (
                            <button key={c} onClick={() => updateSlot(slot.id, { category: c })}
                              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                                slot.category === c
                                  ? c === "Family" ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                                    : "bg-purple-500/20 text-purple-400 border border-purple-500/40"
                                  : "bg-secondary text-muted-foreground border border-border"
                              }`}>{c === "Family" ? "👨‍👩‍👧 Family" : "🧒 Kids"}</button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Post button */}
                    <button
                      onClick={() => handleAdd(slot.id)}
                      disabled={!slot.title.trim() || !slot.videoUrl.trim()}
                      className="w-full bg-primary text-primary-foreground rounded-xl py-3.5 font-['Rajdhani'] font-bold text-base tracking-wide disabled:opacity-40 active:opacity-80 transition-opacity flex items-center justify-center gap-2 mt-1"
                    >
                      <Plus className="w-4 h-4" /> Post Movie to App
                    </button>

                  </div>
                )}
              </div>
            ))}

            {/* Add another movie button */}
            {!slots.some(s => s.posted) && (
              <button
                onClick={() => setSlots(prev => [...prev, blankSlot()])}
                className="w-full border-2 border-dashed border-border rounded-2xl py-4 flex items-center justify-center gap-2 text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="text-sm font-semibold">Add Another Movie</span>
              </button>
            )}
          </div>
        )}



        {/* ── Library ── */}
        {tab === "movies" && (
          <div className="space-y-2">
            {movies.length === 0 ? (
              <p className="text-center py-16 text-muted-foreground text-sm">{t.noMoviesAdmin}</p>
            ) : (
              [...movies].sort((a, b) => b.uploadedAt - a.uploadedAt).map((m) => (
                <div key={m.id} className="bg-card border border-border rounded-xl p-3 flex items-center gap-3">
                  <div className="w-12 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
                    <img src={m.poster} alt={m.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground font-['Rajdhani'] line-clamp-1">{m.title}</p>
                    {m.actor && <p className="text-[10px] text-muted-foreground mt-0.5">🎬 {m.actor}</p>}
                    <div className="flex items-center gap-1.5 mt-1">
                      <QualityBadge quality={m.quality} />
                      <CategoryBadge category={m.category} />
                      {m.genre && <span className="text-[9px] text-muted-foreground">{m.genre}</span>}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">{timeAgo(m.uploadedAt)}</p>
                  </div>
                  <button onClick={() => onDeleteMovie(m.id)}
                    className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* ── Requests ── */}
        {tab === "requests" && (
          <div className="space-y-3">
            {requests.length === 0 ? (
              <p className="text-center py-16 text-muted-foreground text-sm">{t.noRequests}</p>
            ) : (
              [...requests].sort((a, b) => b.timestamp - a.timestamp).map((req) => (
                <div key={req.id} className={`bg-card border rounded-xl p-4 flex items-start gap-3 ${
                  req.status === "fulfilled" ? "border-border opacity-50" : "border-primary/20"
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    req.status === "fulfilled" ? "bg-emerald-500/15" : "bg-primary/10"
                  }`}>
                    {req.status === "fulfilled" ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Bell className="w-4 h-4 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground font-['Rajdhani']">{req.movieName}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      by <span className="text-amber-400">{req.requestedBy}</span> · {timeAgo(req.timestamp)}
                    </p>
                  </div>
                  {req.status === "pending" && (
                    <button onClick={() => onFulfillRequest(req.id)}
                      className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 text-xs font-semibold hover:bg-emerald-500/25 transition-colors">
                      {t.done}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* ── Analytics ── */}
        {tab === "analytics" && (
          <div className="space-y-4">
            {movies.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground text-sm flex flex-col items-center gap-3">
                <BarChart2 className="w-12 h-12 text-muted-foreground/30" />
                {t.noAnalytics}
              </div>
            ) : (
              <>
                {/* Stats grid */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: t.totalMovies, value: movies.length, icon: Film, color: "text-primary" },
                    { label: t.newThisWeek, value: thisWeek, icon: TrendingUp, color: "text-emerald-400" },
                    { label: t.totalDownloads, value: downloadedIds.length, icon: Download, color: "text-blue-400" },
                    { label: t.totalFavorites, value: favoriteIds.length, icon: Heart, color: "text-red-400" },
                    { label: t.hdMovies, value: movies.filter((m) => m.quality === "HD").length, icon: Star, color: "text-emerald-400" },
                    { label: t.dvdMovies, value: movies.filter((m) => m.quality === "DVD").length, icon: Film, color: "text-blue-400" },
                    { label: t.kidsMovies, value: movies.filter((m) => m.category === "Kids").length, icon: Users, color: "text-purple-400" },
                    { label: t.pendingRequests, value: pendingRequests.length, icon: Bell, color: "text-amber-400" },
                  ].map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="bg-card border border-border rounded-xl p-3 flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0 ${color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xl font-bold text-foreground font-['Rajdhani']">{value}</p>
                        <p className="text-[10px] text-muted-foreground leading-tight">{label}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Genre breakdown */}
                <div className="bg-card border border-border rounded-xl p-4">
                  <h4 className="text-sm font-bold text-foreground font-['Rajdhani'] mb-3 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-primary" /> Genre Breakdown
                  </h4>
                  <div className="space-y-2">
                    {GENRES.filter((g) => movies.some((m) => m.genre === g)).map((g) => {
                      const count = movies.filter((m) => m.genre === g).length;
                      const pct = Math.round((count / movies.length) * 100);
                      return (
                        <div key={g}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-muted-foreground">{g}</span>
                            <span className="text-xs font-semibold text-foreground">{count}</span>
                          </div>
                          <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* ── Admin FAB: visible on every tab except "add" ── */}
      {tab !== "add" && (
        <button
          id="admin-post-fab"
          onClick={() => {
            setTab("add");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="fixed bottom-6 right-4 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          style={{
            background: "linear-gradient(135deg, #f0b429 0%, #e07b00 100%)",
            boxShadow: "0 0 0 4px rgba(240,180,41,0.2), 0 8px 24px rgba(240,180,41,0.35)",
          }}
          aria-label="Post new movie"
        >
          <Plus className="w-7 h-7 text-white" strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [movies, setMovies]           = useState<Movie[]>([]);
  const [requests, setRequests]       = useState<MovieRequest[]>([]);
  const [downloadedIds, setDownloads] = useLocalStorage<string[]>(LS_DOWNLOADS, []);
  const [favoriteIds, setFavorites]   = useLocalStorage<string[]>(LS_FAVORITES, []);
  const [watchLaterIds, setWatchLater]= useLocalStorage<string[]>(LS_WATCHLATER, []);
  const [ratings, setRatings]         = useLocalStorage<Record<string, number>>(LS_RATINGS, {});
  const [currentUser, setCurrentUser] = useLocalStorage<User | null>(LS_USER, null);
  const [lang, setLangRaw]            = useLocalStorage<Lang>(LS_LANG, "en");
  const setLang = (l: Lang) => setLangRaw(l);
  const t = STRINGS[lang];

  useEffect(() => {
    // Fetch initial movies
    const fetchData = async () => {
      try {
        const { data: mData } = await supabase.from('movies').select('*').order('uploadedAt', { ascending: false });
        if (mData) setMovies(mData as Movie[]);
        const { data: rData } = await supabase.from('requests').select('*').order('timestamp', { ascending: false });
        if (rData) setRequests(rData as MovieRequest[]);
      } catch (err) {
        console.error("Supabase fetch failed (check keys):", err);
      }
    };
    fetchData();

    // Setup real-time subscription
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'movies' }, () => fetchData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, () => fetchData())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const addMovie = async (m: Movie) => {
    setMovies([m, ...movies]);
    try { await supabase.from('movies').insert(m); } catch (e) {}
  };

  const deleteMovie = async (id: string) => {
    setMovies(movies.filter((m) => m.id !== id));
    try { await supabase.from('movies').delete().eq('id', id); } catch (e) {}
    setDownloads(downloadedIds.filter((d) => d !== id)); 
    setFavorites(favoriteIds.filter((f) => f !== id)); 
    setWatchLater(watchLaterIds.filter((w) => w !== id));
  };

  const addRequest = async (name: string, by: string) => {
    const req: MovieRequest = { id: uid(), movieName: name, requestedBy: by, timestamp: Date.now(), status: "pending" };
    setRequests([req, ...requests]);
    try { await supabase.from('requests').insert(req); } catch (e) {}
  };

  const fulfillRequest = async (id: string) => {
    setRequests(requests.map((r) => r.id === id ? { ...r, status: "fulfilled" } : r));
    try { await supabase.from('requests').update({ status: 'fulfilled' }).eq('id', id); } catch (e) {}
  };

  const toggle = (arr: string[], id: string, set: (v: string[]) => void) =>
    set(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  return (
    <LangContext.Provider value={{ lang, t, setLang }}>
      {!currentUser ? (
        <LoginScreen onLogin={setCurrentUser} />
      ) : currentUser.role === "admin" ? (
        <AdminPanel
          movies={movies} requests={requests}
          downloadedIds={downloadedIds} favoriteIds={favoriteIds}
          onAddMovie={addMovie}
          onDeleteMovie={deleteMovie}
          onFulfillRequest={fulfillRequest}
          onLogout={() => setCurrentUser(null)}
        />
      ) : (
        <HomeScreen
          user={currentUser} movies={movies} requests={requests}
          downloadedIds={downloadedIds} favoriteIds={favoriteIds}
          watchLaterIds={watchLaterIds} ratings={ratings}
          onRequest={addRequest}
          onDownload={(id) => { if (!downloadedIds.includes(id)) setDownloads([...downloadedIds, id]); }}
          onToggleFavorite={(id) => toggle(favoriteIds, id, setFavorites)}
          onToggleWatchLater={(id) => toggle(watchLaterIds, id, setWatchLater)}
          onRate={(id, v) => setRatings({ ...ratings, [id]: v })}
          onLogout={() => setCurrentUser(null)}
        />
      )}
    </LangContext.Provider>
  );
}
