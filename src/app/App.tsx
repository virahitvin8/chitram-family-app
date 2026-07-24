import { useState, useRef, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import {
  Film, Download, Star, Clock, Search, LogOut, Plus, X,
  Settings, Users, MessageSquare, Check, Trash2, Eye, EyeOff,
  Bell, CheckCircle2, Play, Globe, Heart, Bookmark, BookmarkCheck,
  BarChart2, TrendingUp, Calendar, Filter, Sparkles, Clapperboard,
  Share2, Copy,
} from "lucide-react";
import familyPhoto from "@/imports/image-1.png";
import officialLogo from "@/imports/image-2.png";

// ─── Modular Imports ──────────────────────────────────────────────────────────
import type {
  Movie, MovieRequest, User, Quality, Category, Genre, Strings,
  MainTab, SubTab, AdminTab, AppScreen, PlaybackProgress,
} from "./types";
import {
  ADMIN_PASSWORD, APP_VERSION, STRINGS, GENRES, NGRK_FAMILIES, NGRK_FIRST_NAMES,
  NGRK_SURNAMES, isNGRKMember, FAMILY_COLOR, REEL_FILTERS, REEL_TEMPLATES,
  LS_DOWNLOADS, LS_FAVORITES, LS_WATCHLATER, LS_RATINGS, LS_USER, LS_LANG,
  LS_LASTVISIT, timeAgo, dayLabel, uid, formatTime, getDirectVideoUrl,
} from "./constants";
import { LangContext, useLang, useLocalStorage, usePlaybackProgress, useChat, useReels, useAppUpdate } from "./hooks";
import type { Lang } from "./types";

// ─── Component Imports ────────────────────────────────────────────────────────
import ChitramLogo from "./components/ChitramLogo";
import VideoPlayer from "./components/VideoPlayer";
import ChatScreen from "./components/ChatScreen";
import ReelsScreen from "./components/ReelsScreen";
import ReelUploader from "./components/ReelUploader";
import BottomNav from "./components/BottomNav";
import UpdateBanner from "./components/UpdateBanner";
import MovieRulzGrabber from "./components/MovieRulzGrabber";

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
  movie, isDownloaded, isFavorite, isWatchLater, isNew, hasProgress,
  onToggleFavorite, onToggleWatchLater, onClick,
}: {
  movie: Movie; isDownloaded: boolean; isFavorite: boolean; isWatchLater: boolean; isNew?: boolean; hasProgress?: boolean;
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

        {/* Continue watching indicator */}
        {hasProgress && (
          <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/20">
            <div className="h-full bg-primary rounded-r" style={{ width: "40%" }} />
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

// ─── Movie Bottom Sheet (Enhanced with Watch Now + Resume) ────────────────────

function MovieBottomSheet({ movie, isDownloaded, isFavorite, isWatchLater, userRating,
  savedProgress, onClose, onDownload, onWatchNow, onToggleFavorite, onToggleWatchLater, onRate }: {
  movie: Movie; isDownloaded: boolean; isFavorite: boolean; isWatchLater: boolean; userRating: number;
  savedProgress: PlaybackProgress | null;
  onClose: () => void; onDownload: () => void; onWatchNow: () => void;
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

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: movie.title, text: `Watch ${movie.title} on Chitram!`, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(movie.videoUrl);
      }
    } catch {}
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
                <button
                  onClick={handleShare}
                  className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border bg-secondary text-muted-foreground border-border"
                >
                  <Share2 className="w-3.5 h-3.5" /> {t.share}
                </button>
              </div>
            </div>
          </div>

          {/* Rating */}
          <div className="bg-secondary/50 border border-border rounded-xl p-3 mb-4">
            <p className="text-xs text-muted-foreground mb-2 font-medium">{t.rateThis}</p>
            <StarRating value={userRating} onChange={onRate} />
          </div>

          {/* Watch Now Button (NEW - opens in-app player) */}
          <button
            onClick={onWatchNow}
            className="w-full rounded-xl py-4 flex items-center justify-center gap-2.5 font-['Rajdhani'] font-bold text-lg tracking-wide active:opacity-80 transition-opacity bg-gradient-to-r from-primary to-amber-500 text-primary-foreground mb-3 shadow-lg shadow-primary/20"
          >
            <Play className="w-5 h-5" />
            {savedProgress && savedProgress.progress_seconds > 10
              ? `${t.resumeFrom} ${formatTime(savedProgress.progress_seconds)}`
              : t.watchNow}
          </button>

          {/* Download */}
          {movie.downloadable !== false && (
            <button
              onClick={handleDownload}
              className={`w-full rounded-xl py-4 flex items-center justify-center gap-2.5 font-['Rajdhani'] font-bold text-lg tracking-wide active:opacity-80 transition-opacity ${
                isDownloaded
                  ? "bg-emerald-600/15 text-emerald-400 border border-emerald-500/30"
                  : "bg-secondary text-foreground border border-border"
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

// ─── Splash Screen (Inspired by SHUATSPHERE) ─────────────────────────────────

function SplashScreen({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onFinish, 2800);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-[10000] bg-[#07091a] flex flex-col items-center justify-center overflow-hidden">
      {/* Particle background */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-primary/40 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animation: `float ${2 + Math.random() * 3}s ease-in-out infinite ${Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* Logo */}
      <div className="relative z-10 mb-6">
        <div className="relative">
          <ChitramLogo size={120} spin />
          <div className="absolute inset-0 rounded-full blur-2xl bg-primary/20 -z-10" style={{ animation: "pulse 2s ease-in-out infinite" }} />
        </div>
      </div>

      {/* Title */}
      <h1
        className="font-['Rajdhani'] font-bold text-5xl text-foreground tracking-[0.2em] mb-2 z-10"
        style={{ textShadow: "0 0 30px rgba(240,180,41,0.5), 0 2px 8px rgba(0,0,0,0.8)" }}
      >
        CHITRAM
      </h1>
      <p className="text-primary/60 text-xs tracking-[0.3em] font-['Rajdhani'] font-bold uppercase z-10">
        Family · Movies · Connect
      </p>

      <style>{`
        @keyframes float {
          0%, 100% { opacity: 0; transform: translateY(0); }
          50% { opacity: 0.6; transform: translateY(-20px); }
        }
      `}</style>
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

      <div className="mb-5 text-center">
        <div className="flex justify-center mb-2">
          <ChitramLogo size={110} spin={false} />
        </div>
        <h1 className="font-['Rajdhani'] font-bold text-5xl text-foreground tracking-[0.18em] mb-1"
          style={{ textShadow: "0 0 24px rgba(240,180,41,0.5), 0 2px 8px rgba(0,0,0,0.8)" }}>
          {lang === "en" ? "CHITRAM" : "చిత్రం"}
        </h1>
        <div className="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/25 rounded-full px-4 py-1.5 mb-2">
          <Sparkles className="w-3 h-3 text-primary" />
          <span className="text-primary font-bold text-xs tracking-[0.2em] font-['Rajdhani']">NGRK</span>
          <span className="text-primary/40 text-xs">·</span>
          <span className="text-primary/70 text-[11px] font-medium">{t.ngrkOnly}</span>
        </div>
        <p className="text-muted-foreground text-[11px] tracking-wide">{t.ngrkSub}</p>

        <div className="flex justify-center mt-3">
          <div className="relative">
            <div className="absolute inset-0 rounded-full"
              style={{ boxShadow: "0 0 16px 4px rgba(240,180,41,0.35)", borderRadius: "50%" }} />
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-primary/70">
              <img src={familyPhoto} alt="NGRK Family" className="w-full h-full object-cover" />
            </div>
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
  progressList, onRequest, onDownload, onToggleFavorite, onToggleWatchLater, onRate, onWatchMovie,
  onLogout }: {
  user: User; movies: Movie[]; requests: MovieRequest[];
  downloadedIds: string[]; favoriteIds: string[]; watchLaterIds: string[];
  ratings: Record<string, number>; progressList: PlaybackProgress[];
  onRequest: (name: string, by: string) => void;
  onDownload: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onToggleWatchLater: (id: string) => void;
  onRate: (id: string, v: number) => void;
  onWatchMovie: (movie: Movie) => void;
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

  const [lastVisit] = useState(() => Number(localStorage.getItem(LS_LASTVISIT) || Date.now() - 86400000 * 7));
  const newCount = movies.filter((m) => m.uploadedAt > lastVisit).length;
  
  useEffect(() => {
    const timer = setTimeout(() => localStorage.setItem(LS_LASTVISIT, String(Date.now())), 5000);
    return () => clearTimeout(timer);
  }, []);

  // Continue Watching — movies with saved progress
  const continueWatching = progressList
    .filter(p => p.progress_seconds > 10 && movies.some(m => m.id === p.movie_id))
    .sort((a, b) => b.last_watched - a.last_watched)
    .slice(0, 10);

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

  const getProgress = (movieId: string) => progressList.find(p => p.movie_id === movieId) || null;

  return (
    <div className="flex flex-col h-full bg-background">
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
      <main className="flex-1 px-3 py-3 pb-24 overflow-y-auto">
        {/* Continue Watching Strip */}
        {continueWatching.length > 0 && activeTab === "ALL" && !search && !genreFilter && (
          <div className="mb-4">
            <p className="text-xs font-bold text-primary/80 uppercase tracking-widest font-['Rajdhani'] mb-2 px-1 flex items-center gap-1.5">
              <Play className="w-3 h-3" /> {t.continueWatching}
            </p>
            <div className="flex gap-2.5 overflow-x-auto scrollbar-none pb-1">
              {continueWatching.map((prog) => {
                const movie = movies.find(m => m.id === prog.movie_id);
                if (!movie) return null;
                const pct = prog.duration_seconds ? (prog.progress_seconds / prog.duration_seconds) * 100 : 30;
                return (
                  <div key={prog.id} className="flex-shrink-0 w-28 cursor-pointer active:scale-95 transition-transform"
                    onClick={() => onWatchMovie(movie)}>
                    <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-muted mb-1">
                      <img src={movie.poster} alt={movie.title} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                        <div className="h-full bg-primary rounded-r" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="absolute bottom-2 left-2 right-2">
                        <p className="text-white text-[10px] font-semibold line-clamp-1">{movie.title}</p>
                        <p className="text-white/50 text-[9px]">{formatTime(prog.progress_seconds)} left</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
                      hasProgress={progressList.some(p => p.movie_id === movie.id && p.progress_seconds > 10)}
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
                hasProgress={progressList.some(p => p.movie_id === movie.id && p.progress_seconds > 10)}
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
        className="fixed bottom-24 right-4 bg-primary text-primary-foreground rounded-2xl px-4 py-3 flex items-center gap-2 shadow-lg shadow-primary/25 font-['Rajdhani'] font-bold text-sm tracking-wide z-20 active:scale-95 transition-transform">
        <MessageSquare className="w-4 h-4" />
        {t.requestMovie}
      </button>

      {selectedMovie && (
        <MovieBottomSheet
          movie={selectedMovie}
          isDownloaded={downloadedIds.includes(selectedMovie.id)}
          isFavorite={favoriteIds.includes(selectedMovie.id)}
          isWatchLater={watchLaterIds.includes(selectedMovie.id)}
          userRating={ratings[selectedMovie.id] || 0}
          savedProgress={getProgress(selectedMovie.id)}
          onClose={() => setSelectedMovie(null)}
          onDownload={() => onDownload(selectedMovie.id)}
          onWatchNow={() => { onWatchMovie(selectedMovie); setSelectedMovie(null); }}
          onToggleFavorite={() => onToggleFavorite(selectedMovie.id)}
          onToggleWatchLater={() => onToggleWatchLater(selectedMovie.id)}
          onRate={(v) => onRate(selectedMovie.id, v)}
        />
      )}
      {showRequest && <RequestModal user={user} onSubmit={onRequest} onClose={() => setShowRequest(false)} />}
    </div>
  );
}

// ─── Profile Screen ───────────────────────────────────────────────────────────

function ProfileScreen({ user, movies, downloadedIds, favoriteIds, onLogout }: {
  user: User; movies: Movie[]; downloadedIds: string[]; favoriteIds: string[];
  onLogout: () => void;
}) {
  const { t } = useLang();

  return (
    <div className="flex flex-col h-full bg-background overflow-y-auto pb-24">
      {/* Banner */}
      <div className="relative h-32 bg-gradient-to-br from-primary/30 via-[#0d1230] to-emerald-500/10">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,...')] opacity-10" />
      </div>

      {/* Avatar */}
      <div className="px-4 -mt-10 relative z-10">
        <div className="w-20 h-20 bg-primary/15 border-4 border-background rounded-full flex items-center justify-center">
          <span className="text-primary font-['Rajdhani'] font-bold text-3xl">{user.name[0].toUpperCase()}</span>
        </div>
      </div>

      {/* User Info */}
      <div className="px-4 mt-3">
        <h2 className="font-['Rajdhani'] font-bold text-2xl text-foreground">{user.name}</h2>
        <p className="text-muted-foreground text-sm mt-0.5 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 bg-primary/10 text-primary text-[10px] font-bold rounded-full px-2 py-0.5">
            <Sparkles className="w-2.5 h-2.5" /> NGRK Family
          </span>
        </p>

        {/* Stats */}
        <div className="flex gap-4 mt-4">
          {[
            { label: t.movies, value: movies.length, icon: Film },
            { label: t.downloaded, value: downloadedIds.length, icon: Download },
            { label: t.favorites, value: favoriteIds.length, icon: Heart },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="bg-card border border-border rounded-xl p-3 flex-1 text-center">
              <Icon className="w-4 h-4 text-primary mx-auto mb-1" />
              <p className="text-foreground font-['Rajdhani'] font-bold text-lg">{value}</p>
              <p className="text-muted-foreground text-[9px] uppercase tracking-wider">{label}</p>
            </div>
          ))}
        </div>

        {/* App Version */}
        <div className="bg-card border border-border rounded-xl p-4 mt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-foreground text-sm font-semibold font-['Rajdhani']">Chitram App</p>
              <p className="text-muted-foreground text-[10px]">v{APP_VERSION} · NGRK Families</p>
            </div>
            <ChitramLogo size={36} />
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between py-3 px-1">
            <LangToggle />
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-semibold text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/15 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {t.logout}
          </button>
        </div>

        <p className="text-muted-foreground/40 text-[10px] text-center mt-6">{t.footer}</p>
      </div>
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

  // App settings state
  const [settingsVersion, setSettingsVersion] = useState(APP_VERSION);
  const [settingsApkUrl, setSettingsApkUrl] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false);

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
    setSlots(prev => prev.map(s => s.id === slotId ? { ...s, posted: true } : s));
    setTimeout(() => {
      setSlots(prev => [...prev.filter(s => s.id !== slotId), blankSlot()]);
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

  const handleSaveSettings = async () => {
    try {
      await supabase.from("app_config").upsert([
        { key: "latest_version", value: settingsVersion, updated_at: Date.now() },
        { key: "apk_download_url", value: settingsApkUrl, updated_at: Date.now() },
      ], { onConflict: "key" });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2000);
    } catch {}
  };

  const pendingRequests = requests.filter((r) => r.status === "pending");
  const thisWeek = movies.filter((m) => Date.now() - m.uploadedAt < 7 * 86400000).length;

  const adminTabs: { id: AdminTab; label: string; badge?: number }[] = [
    { id: "add", label: t.postMovie },
    { id: "movies", label: `${t.library} (${movies.length})` },
    { id: "requests", label: t.requests, badge: pendingRequests.length > 0 ? pendingRequests.length : undefined },
    { id: "analytics", label: t.analytics },
    { id: "settings", label: "⚙️" },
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

        {/* Post Movie */}
        {tab === "add" && (
          <div className="space-y-4">
            {/* Auto-Grabber */}
            {!slots.some(s => s.posted) && (
              <MovieRulzGrabber
                onImport={(details) => {
                  // Import grabbed details into the first slot
                  const firstSlot = slots[0];
                  if (firstSlot) {
                    updateSlot(firstSlot.id, {
                      title: details.title,
                      year: details.year,
                      poster: details.poster,
                      quality: details.quality,
                      category: details.category,
                      genre: details.genre,
                      videoUrl: details.videoUrl,
                    });
                  }
                }}
              />
            )}

            {slots.map((slot, idx) => (
              <div key={slot.id} className="bg-card border border-border rounded-2xl overflow-hidden">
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
                    <button onClick={() => removeSlot(slot.id)} className="w-6 h-6 flex items-center justify-center rounded-full text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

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
                    <div>
                      <div className="flex justify-between items-end mb-1">
                        <label className="text-[10px] text-muted-foreground uppercase tracking-widest block">Movie Title *</label>
                        {slot.teluguTitle && <span className="text-[10px] text-amber-500 font-semibold">{slot.teluguTitle}</span>}
                      </div>
                      <input value={slot.title} onChange={e => updateSlot(slot.id, { title: e.target.value })}
                        onBlur={e => handleTranslateTelugu(slot.id, e.target.value)}
                        placeholder="e.g. Pushpa 2: The Rule"
                        className="w-full bg-secondary border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary" />
                    </div>

                    <div>
                      <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">🖼 Upload Poster Image *</label>
                      <input type="file" accept="image/*" onChange={e => handleImageUpload(slot.id, e)}
                        className="w-full bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/20 file:text-primary hover:file:bg-primary/30 focus:outline-none focus:border-primary" />
                      {slot.poster && (
                        <div className="mt-2 relative inline-block">
                          <img src={slot.poster} alt="preview" className="w-16 h-24 object-cover rounded-lg border border-border shadow-md" />
                          <button onClick={() => updateSlot(slot.id, { poster: "" })} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-md">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">⬇ Download / Stream Link *</label>
                      <input value={slot.videoUrl} onChange={e => updateSlot(slot.id, { videoUrl: e.target.value })}
                        placeholder="Google Drive / OneDrive / direct link"
                        className="w-full bg-secondary border border-primary/30 rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary" />
                    </div>

                    <div>
                      <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">🎬 Cast (Lead Actor / Actress)</label>
                      <input value={slot.actor} onChange={e => updateSlot(slot.id, { actor: e.target.value })}
                        placeholder="e.g. Allu Arjun, Rashmika..."
                        className="w-full bg-secondary border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary" />
                    </div>

                    <div>
                      <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">📅 Release Date</label>
                      <input type="date" value={slot.releaseDate} onChange={e => updateSlot(slot.id, { releaseDate: e.target.value })}
                        className="w-full bg-secondary border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary" />
                    </div>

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

                    <button onClick={() => handleAdd(slot.id)} disabled={!slot.title.trim() || !slot.videoUrl.trim()}
                      className="w-full bg-primary text-primary-foreground rounded-xl py-3.5 font-['Rajdhani'] font-bold text-base tracking-wide disabled:opacity-40 active:opacity-80 transition-opacity flex items-center justify-center gap-2 mt-1">
                      <Plus className="w-4 h-4" /> Post Movie to App
                    </button>
                  </div>
                )}
              </div>
            ))}
            {!slots.some(s => s.posted) && (
              <button onClick={() => setSlots(prev => [...prev, blankSlot()])}
                className="w-full border-2 border-dashed border-border rounded-2xl py-4 flex items-center justify-center gap-2 text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors">
                <Plus className="w-4 h-4" />
                <span className="text-sm font-semibold">Add Another Movie</span>
              </button>
            )}
          </div>
        )}

        {/* Library */}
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

        {/* Requests */}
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

        {/* Analytics */}
        {tab === "analytics" && (
          <div className="space-y-4">
            {movies.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground text-sm flex flex-col items-center gap-3">
                <BarChart2 className="w-12 h-12 text-muted-foreground/30" />
                {t.noAnalytics}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: t.totalMovies, value: movies.length, icon: Film, color: "text-primary" },
                    { label: t.newThisWeek, value: thisWeek, icon: TrendingUp, color: "text-emerald-400" },
                    { label: t.totalDownloads, value: downloadedIds.length, icon: Download, color: "text-blue-400" },
                    { label: t.totalFavorites, value: favoriteIds.length, icon: Heart, color: "text-red-400" },
                    { label: t.hdMovies, value: movies.filter(m => m.quality === "HD").length, icon: Star, color: "text-emerald-400" },
                    { label: t.dvdMovies, value: movies.filter(m => m.quality === "DVD").length, icon: Film, color: "text-blue-400" },
                    { label: t.kidsMovies, value: movies.filter(m => m.category === "Kids").length, icon: Users, color: "text-purple-400" },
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

                <div className="bg-card border border-border rounded-xl p-4">
                  <h4 className="text-sm font-bold text-foreground font-['Rajdhani'] mb-3 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-primary" /> Genre Breakdown
                  </h4>
                  <div className="space-y-2">
                    {GENRES.filter(g => movies.some(m => m.genre === g)).map(g => {
                      const count = movies.filter(m => m.genre === g).length;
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

        {/* App Settings */}
        {tab === "settings" && (
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-2xl p-5">
              <h3 className="font-['Rajdhani'] font-bold text-lg text-foreground mb-4 flex items-center gap-2">
                <Settings className="w-5 h-5 text-primary" /> {t.appSettings}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">{t.currentVersion}</label>
                  <input value={settingsVersion} onChange={e => setSettingsVersion(e.target.value)}
                    placeholder="2.0.0"
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground uppercase tracking-widest block mb-1">{t.apkDownloadUrl}</label>
                  <input value={settingsApkUrl} onChange={e => setSettingsApkUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full bg-secondary border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary" />
                </div>
                <button onClick={handleSaveSettings}
                  className={`w-full rounded-xl py-3.5 font-['Rajdhani'] font-bold text-base tracking-wide transition-all flex items-center justify-center gap-2 ${
                    settingsSaved
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      : "bg-primary text-primary-foreground"
                  }`}>
                  {settingsSaved ? <><Check className="w-4 h-4" /> Saved!</> : <>{t.saveSettings}</>}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {tab !== "add" && (
        <button id="admin-post-fab"
          onClick={() => { setTab("add"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
          className="fixed bottom-6 right-4 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          style={{ background: "linear-gradient(135deg, #f0b429 0%, #e07b00 100%)", boxShadow: "0 0 0 4px rgba(240,180,41,0.2), 0 8px 24px rgba(240,180,41,0.35)" }}
          aria-label="Post new movie">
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

  // New v2 state
  const [activeScreen, setActiveScreen] = useState<AppScreen>("home");
  const [showSplash, setShowSplash] = useState(true);
  const [watchingMovie, setWatchingMovie] = useState<Movie | null>(null);
  const [showReelUploader, setShowReelUploader] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  // Hooks for new features
  const playback = usePlaybackProgress(currentUser?.name || "");
  const chat = useChat(currentUser?.name || "");
  const reels = useReels(currentUser?.name || "");
  const appUpdate = useAppUpdate(APP_VERSION);

  // Unread chat count
  const [lastChatTs] = useLocalStorage<number>("chitram_last_chat_ts", 0);
  const unreadChatCount = chat.messages.filter(m => m.timestamp > lastChatTs && m.sender_name !== currentUser?.name).length;

  useEffect(() => {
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

  const handleWatchMovie = useCallback((movie: Movie) => {
    setWatchingMovie(movie);
  }, []);

  // Update last chat timestamp when viewing chat
  useEffect(() => {
    if (activeScreen === "chat" && chat.messages.length > 0) {
      const latest = Math.max(...chat.messages.map(m => m.timestamp));
      localStorage.setItem("chitram_last_chat_ts", String(latest));
    }
  }, [activeScreen, chat.messages]);

  return (
    <LangContext.Provider value={{ lang, t, setLang }}>
      {/* Splash Screen */}
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Update Banner */}
      {!updateDismissed && appUpdate.updateAvailable && currentUser && (
        <UpdateBanner
          latestVersion={appUpdate.latestVersion}
          downloadUrl={appUpdate.downloadUrl}
          updateAvailable={appUpdate.updateAvailable}
          onDismiss={() => setUpdateDismissed(true)}
        />
      )}

      {/* Video Player Overlay */}
      {watchingMovie && (
        <VideoPlayer
          videoUrl={getDirectVideoUrl(watchingMovie.videoUrl)}
          movieTitle={watchingMovie.title}
          poster={watchingMovie.poster}
          savedProgress={playback.getProgress(watchingMovie.id)}
          onSaveProgress={(seconds, duration) => playback.saveProgress(watchingMovie.id, seconds, duration)}
          onClearProgress={() => playback.clearProgress(watchingMovie.id)}
          onClose={() => setWatchingMovie(null)}
        />
      )}

      {/* Reel Uploader Overlay */}
      {showReelUploader && currentUser && (
        <ReelUploader
          user={currentUser}
          onUpload={(reel) => { reels.uploadReel(reel); setShowReelUploader(false); }}
          onClose={() => setShowReelUploader(false)}
        />
      )}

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
        <div className="min-h-screen bg-background flex flex-col max-w-[430px] mx-auto">
          {/* Main content area */}
          <div className="flex-1 flex flex-col" style={{ display: activeScreen === "home" ? "flex" : "none" }}>
            <HomeScreen
              user={currentUser} movies={movies} requests={requests}
              downloadedIds={downloadedIds} favoriteIds={favoriteIds}
              watchLaterIds={watchLaterIds} ratings={ratings}
              progressList={playback.progress}
              onRequest={addRequest}
              onDownload={(id) => { if (!downloadedIds.includes(id)) setDownloads([...downloadedIds, id]); }}
              onToggleFavorite={(id) => toggle(favoriteIds, id, setFavorites)}
              onToggleWatchLater={(id) => toggle(watchLaterIds, id, setWatchLater)}
              onRate={(id, v) => setRatings({ ...ratings, [id]: v })}
              onWatchMovie={handleWatchMovie}
              onLogout={() => setCurrentUser(null)}
            />
          </div>

          <div className="flex-1" style={{ display: activeScreen === "reels" ? "flex" : "none", height: "100vh" }}>
            <div className="w-full h-full">
              <ReelsScreen
                user={currentUser}
                reels={reels.reels}
                onLike={reels.likeReel}
                onView={reels.incrementViews}
                onUploadPress={() => setShowReelUploader(true)}
              />
            </div>
          </div>

          <div className="flex-1 flex flex-col" style={{ display: activeScreen === "chat" ? "flex" : "none", height: "calc(100vh - 80px)" }}>
            <ChatScreen
              user={currentUser}
              messages={chat.messages}
              onSend={chat.sendMessage}
              onSendMedia={chat.sendMedia}
            />
          </div>

          <div className="flex-1 flex flex-col" style={{ display: activeScreen === "downloads" ? "flex" : "none" }}>
            <HomeScreen
              user={currentUser} movies={movies.filter(m => downloadedIds.includes(m.id))} requests={[]}
              downloadedIds={downloadedIds} favoriteIds={favoriteIds}
              watchLaterIds={watchLaterIds} ratings={ratings}
              progressList={playback.progress}
              onRequest={() => {}}
              onDownload={(id) => { if (!downloadedIds.includes(id)) setDownloads([...downloadedIds, id]); }}
              onToggleFavorite={(id) => toggle(favoriteIds, id, setFavorites)}
              onToggleWatchLater={(id) => toggle(watchLaterIds, id, setWatchLater)}
              onRate={(id, v) => setRatings({ ...ratings, [id]: v })}
              onWatchMovie={handleWatchMovie}
              onLogout={() => setCurrentUser(null)}
            />
          </div>

          <div className="flex-1 flex flex-col" style={{ display: activeScreen === "profile" ? "flex" : "none" }}>
            <ProfileScreen
              user={currentUser}
              movies={movies}
              downloadedIds={downloadedIds}
              favoriteIds={favoriteIds}
              onLogout={() => setCurrentUser(null)}
            />
          </div>

          {/* Bottom Navigation */}
          <BottomNav
            active={activeScreen}
            onChange={setActiveScreen}
            chatBadge={unreadChatCount > 0 ? unreadChatCount : undefined}
            downloadBadge={downloadedIds.length > 0 ? downloadedIds.length : undefined}
          />
        </div>
      )}
    </LangContext.Provider>
  );
}
