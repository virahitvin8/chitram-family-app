import type { Lang, Genre, Strings } from "./types";

// ─── App Version ──────────────────────────────────────────────────────────────
export const APP_VERSION = "3.0.0";

// ─── Admin ────────────────────────────────────────────────────────────────────
export const ADMIN_PASSWORD = "chitram2024";

// ─── localStorage Keys ───────────────────────────────────────────────────────
export const LS_MOVIES     = "chitram_movies";
export const LS_REQUESTS   = "chitram_requests";
export const LS_USER       = "chitram_user";
export const LS_DOWNLOADS  = "chitram_downloads";
export const LS_FAVORITES  = "chitram_favorites";
export const LS_WATCHLATER = "chitram_watchlater";
export const LS_RATINGS    = "chitram_ratings";
export const LS_LANG       = "chitram_lang";
export const LS_LASTVISIT  = "chitram_lastvisit";
export const LS_CHAT_DRAFT = "chitram_chat_draft";
export const LS_LAST_CHAT  = "chitram_last_chat_ts";

// ─── Genres ───────────────────────────────────────────────────────────────────
export const GENRES: Genre[] = ["Action", "Drama", "Comedy", "Romance", "Thriller", "Cartoon", "Animation", "Learning", "Other"];

// ─── NGRK Families ────────────────────────────────────────────────────────────
export const NGRK_FAMILIES = [
  { surname: "Neelam",     color: "amber",   members: ["Akshit", "Ramesh", "Vimala"] },
  { surname: "Gangisetty", color: "emerald", members: ["Muni Kumar", "Pardvin", "Guna Sai"] },
  { surname: "Ramisetty",  color: "blue",    members: ["Sreenu"] },
  { surname: "Kola",       color: "purple",  members: ["Divya", "Siva"] },
] as const;

export const NGRK_FIRST_NAMES = NGRK_FAMILIES.flatMap((f) => f.members.map((m) => m.toLowerCase()));
export const NGRK_SURNAMES    = NGRK_FAMILIES.map((f) => f.surname.toLowerCase());

export function isNGRKMember(name: string): boolean {
  const lower = name.toLowerCase().trim();
  if (NGRK_FIRST_NAMES.includes(lower)) return true;
  return NGRK_SURNAMES.some((s) => lower.includes(s));
}

export const FAMILY_COLOR: Record<string, string> = {
  amber:   "bg-amber-500/15 text-amber-400 border-amber-500/30",
  emerald: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  blue:    "bg-blue-500/15 text-blue-400 border-blue-500/30",
  purple:  "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

export function getFamilyColor(name: string): string {
  const lower = name.toLowerCase().trim();
  for (const fam of NGRK_FAMILIES) {
    if (fam.members.some(m => m.toLowerCase() === lower) || lower.includes(fam.surname.toLowerCase())) {
      return fam.color;
    }
  }
  return "amber";
}

export function getFamilyColorHex(name: string): string {
  const color = getFamilyColor(name);
  const map: Record<string, string> = {
    amber: "#f59e0b",
    emerald: "#10b981",
    blue: "#3b82f6",
    purple: "#a855f7",
  };
  return map[color] || "#f59e0b";
}

// ─── Reel Filters ─────────────────────────────────────────────────────────────
export const REEL_FILTERS = [
  { id: "none",    label: "Normal",  css: "none" },
  { id: "vintage", label: "Vintage", css: "sepia(0.6) contrast(1.1) brightness(0.9)" },
  { id: "warm",    label: "Warm",    css: "saturate(1.4) hue-rotate(-10deg) brightness(1.05)" },
  { id: "cool",    label: "Cool",    css: "saturate(0.8) hue-rotate(20deg) brightness(1.05)" },
  { id: "bw",      label: "B&W",     css: "grayscale(1) contrast(1.2)" },
  { id: "vivid",   label: "Vivid",   css: "saturate(1.8) contrast(1.15) brightness(1.05)" },
] as const;

// ─── Reel Templates ───────────────────────────────────────────────────────────
export const REEL_TEMPLATES = [
  { id: "none",     label: "None" },
  { id: "bold",     label: "Bold Title" },
  { id: "subtitle", label: "Subtitle" },
  { id: "minimal",  label: "Minimal" },
] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function dayLabel(ts: number, t: Strings): string {
  const now = new Date();
  const d = new Date(ts);
  const diffDays = Math.floor((now.setHours(0,0,0,0) - d.setHours(0,0,0,0)) / 86400000);
  if (diffDays === 0) return t.today;
  if (diffDays === 1) return t.yesterday;
  return `${diffDays} ${t.daysAgo}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function getDirectVideoUrl(url: string): string {
  if (!url) return "";
  
  // Google Drive share link translation
  const driveMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    return `https://docs.google.com/uc?export=download&id=${driveMatch[1]}`;
  }
  
  // Dropbox translation
  if (url.includes("dropbox.com")) {
    return url.replace("www.dropbox.com", "dl.dropboxusercontent.com").replace("?dl=0", "").replace("&dl=0", "");
  }
  
  // OneDrive translation
  if (url.includes("onedrive.live.com")) {
    return url.replace("redir?", "download?").replace("embed?", "download?");
  }
  
  return url;
}

// ─── Language System ──────────────────────────────────────────────────────────

export const STRINGS: Record<Lang, Strings> = {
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
    // New v2 strings
    chat: "Chat",
    reels: "Reels",
    profile: "Profile",
    home: "Home",
    watchNow: "▶ Watch Now",
    resumeFrom: "Resume from",
    startOver: "Start Over",
    continueWatching: "Continue Watching",
    sendMessage: "Send",
    typeMessage: "Type a message...",
    online: "Online",
    offline: "Offline",
    uploadReel: "Upload Reel",
    addCaption: "Add a caption...",
    addSong: "Add song name...",
    selectFilter: "Select Filter",
    posting: "Posting...",
    updateAvailable: "Update Available!",
    tapToUpdate: "Tap to update Chitram",
    appSettings: "App Settings",
    currentVersion: "Current Version",
    apkDownloadUrl: "APK Download URL",
    saveSettings: "Save Settings",
    noReels: "No reels yet",
    noReelsSub: "Be the first to share a moment!",
    share: "Share",
    copied: "Link copied!",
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
    // New v2 strings
    chat: "చాట్",
    reels: "రీల్స్",
    profile: "ప్రొఫైల్",
    home: "హోమ్",
    watchNow: "▶ ఇప్పుడు చూడండి",
    resumeFrom: "కొనసాగించు",
    startOver: "మొదటి నుండి",
    continueWatching: "చూడటం కొనసాగించండి",
    sendMessage: "పంపు",
    typeMessage: "సందేశం టైప్ చేయండి...",
    online: "ఆన్‌లైన్",
    offline: "ఆఫ్‌లైన్",
    uploadReel: "రీల్ అప్లోడ్",
    addCaption: "క్యాప్షన్ జోడించండి...",
    addSong: "పాట పేరు జోడించండి...",
    selectFilter: "ఫిల్టర్ ఎంచుకోండి",
    posting: "పోస్ట్ చేస్తోంది...",
    updateAvailable: "అప్‌డేట్ అందుబాటులో ఉంది!",
    tapToUpdate: "చిత్రం అప్‌డేట్ చేయడానికి నొక్కండి",
    appSettings: "యాప్ సెట్టింగ్‌లు",
    currentVersion: "ప్రస్తుత వెర్షన్",
    apkDownloadUrl: "APK డౌన్లోడ్ URL",
    saveSettings: "సెట్టింగ్‌లు సేవ్ చేయండి",
    noReels: "ఇంకా రీల్స్ లేవు",
    noReelsSub: "ఒక క్షణాన్ని పంచుకోండి!",
    share: "షేర్",
    copied: "లింక్ కాపీ అయింది!",
  },
};
