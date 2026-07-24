import { useState, useRef, useEffect, useCallback } from "react";
import {
  Heart, MessageCircle, Share2, Eye, Music2,
  ChevronUp, ChevronDown, Play, Pause,
} from "lucide-react";
import { useLang } from "../hooks";
import { timeAgo, getFamilyColor, getFamilyColorHex } from "../constants";
import type { Reel, User } from "../types";

interface ReelsScreenProps {
  user: User;
  reels: Reel[];
  onLike: (reelId: string) => void;
  onView: (reelId: string) => void;
  onUploadPress: () => void;
}

export default function ReelsScreen({ user, reels, onLike, onView, onUploadPress }: ReelsScreenProps) {
  const { t } = useLang();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [likeAnimations, setLikeAnimations] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  const currentReel = reels[currentIndex];

  // Play current, pause others
  useEffect(() => {
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      if (i === currentIndex) {
        v.play().catch(() => {});
        onView(reels[i].id);
      } else {
        v.pause();
        v.currentTime = 0;
      }
    });
  }, [currentIndex, reels, onView]);

  // Swipe handling
  const touchStart = useRef<{ y: number; time: number } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStart.current = { y: e.touches[0].clientY, time: Date.now() };
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    const dt = Date.now() - touchStart.current.time;

    if (dt < 500 && Math.abs(dy) > 60) {
      if (dy < 0 && currentIndex < reels.length - 1) {
        // Swipe up — next
        setCurrentIndex(prev => prev + 1);
      } else if (dy > 0 && currentIndex > 0) {
        // Swipe down — prev
        setCurrentIndex(prev => prev - 1);
      }
    }
    touchStart.current = null;
  }, [currentIndex, reels.length]);

  // Double tap to like
  const lastTap = useRef(0);
  const handleDoubleTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTap.current < 300 && currentReel) {
      onLike(currentReel.id);
      // Show heart animation
      setLikeAnimations(prev => ({ ...prev, [currentReel.id]: true }));
      setTimeout(() => {
        setLikeAnimations(prev => ({ ...prev, [currentReel.id]: false }));
      }, 800);
    }
    lastTap.current = now;
  }, [currentReel, onLike]);

  // Toggle play/pause on single tap
  const [paused, setPaused] = useState(false);
  const togglePlayPause = useCallback(() => {
    const v = videoRefs.current[currentIndex];
    if (!v) return;
    if (v.paused) {
      v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  }, [currentIndex]);

  const handleShare = useCallback(async () => {
    if (!currentReel) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Chitram Reel", text: currentReel.caption || "Check out this reel!", url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
      }
    } catch {}
  }, [currentReel]);

  if (reels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-6">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
          <span className="text-4xl">🎬</span>
        </div>
        <p className="text-foreground font-['Rajdhani'] font-bold text-xl">{t.noReels}</p>
        <p className="text-muted-foreground text-sm">{t.noReelsSub}</p>
        <button onClick={onUploadPress}
          className="mt-2 px-6 py-3 bg-primary text-primary-foreground rounded-2xl font-['Rajdhani'] font-bold text-base tracking-wide flex items-center gap-2 shadow-lg shadow-primary/25">
          <Play className="w-4 h-4" /> {t.uploadReel}
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full bg-black overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={handleDoubleTap}
    >
      {/* Reel videos */}
      {reels.map((reel, i) => (
        <div
          key={reel.id}
          className="absolute inset-0 transition-transform duration-300 ease-out"
          style={{
            transform: `translateY(${(i - currentIndex) * 100}%)`,
            zIndex: i === currentIndex ? 10 : 1,
          }}
        >
          <video
            ref={(el) => { videoRefs.current[i] = el; }}
            src={reel.video_url}
            className="w-full h-full object-cover"
            loop
            playsInline
            muted={i !== currentIndex}
            preload={Math.abs(i - currentIndex) <= 1 ? "auto" : "none"}
            style={{ filter: reel.filter_applied || "none" }}
            onClick={(e) => { e.stopPropagation(); togglePlayPause(); }}
          />

          {/* Gradient overlays */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/70 pointer-events-none" />

          {/* Paused indicator */}
          {paused && i === currentIndex && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-16 h-16 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center">
                <Play className="w-8 h-8 text-white ml-1" />
              </div>
            </div>
          )}

          {/* Like animation */}
          {likeAnimations[reel.id] && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <Heart className="w-24 h-24 text-red-500 fill-red-500 animate-ping" style={{ animationDuration: "0.6s" }} />
            </div>
          )}

          {/* Template overlays */}
          {reel.template === "bold" && reel.caption && (
            <div className="absolute top-1/3 left-4 right-4 pointer-events-none">
              <p className="text-white font-['Rajdhani'] font-bold text-4xl text-center drop-shadow-lg"
                style={{ textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}>
                {reel.caption}
              </p>
            </div>
          )}
          {reel.template === "subtitle" && reel.caption && (
            <div className="absolute bottom-32 left-4 right-4 pointer-events-none">
              <div className="bg-black/50 backdrop-blur-sm rounded-lg px-4 py-2 mx-auto max-w-[80%]">
                <p className="text-white text-center text-sm">{reel.caption}</p>
              </div>
            </div>
          )}

          {/* Bottom info */}
          {i === currentIndex && (
            <div className="absolute bottom-4 left-4 right-16 z-10 pointer-events-none">
              {/* Creator */}
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2"
                  style={{
                    backgroundColor: `${getFamilyColorHex(reel.creator_name)}20`,
                    borderColor: getFamilyColorHex(reel.creator_name),
                    color: getFamilyColorHex(reel.creator_name),
                  }}>
                  {reel.creator_name[0].toUpperCase()}
                </div>
                <span className="text-white font-semibold text-sm drop-shadow-lg">{reel.creator_name}</span>
              </div>

              {/* Caption (if not template-rendered) */}
              {reel.caption && reel.template !== "bold" && reel.template !== "subtitle" && (
                <p className="text-white text-sm mb-2 drop-shadow-lg line-clamp-3">{reel.caption}</p>
              )}

              {/* Song */}
              {reel.song_name && (
                <div className="flex items-center gap-2 mt-1">
                  <Music2 className="w-3.5 h-3.5 text-white/70" />
                  <p className="text-white/70 text-xs truncate">♫ {reel.song_name}</p>
                </div>
              )}
            </div>
          )}

          {/* Right side actions */}
          {i === currentIndex && (
            <div className="absolute right-3 bottom-24 flex flex-col items-center gap-5 z-10">
              {/* Like */}
              <button
                onClick={(e) => { e.stopPropagation(); onLike(reel.id); }}
                className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
              >
                <div className={`w-11 h-11 rounded-full flex items-center justify-center ${
                  reel.likes.includes(user.name) ? "bg-red-500/20" : "bg-black/30 backdrop-blur-sm"
                }`}>
                  <Heart className={`w-6 h-6 ${
                    reel.likes.includes(user.name) ? "text-red-500 fill-red-500" : "text-white"
                  }`} />
                </div>
                <span className="text-white text-[10px] font-bold drop-shadow">{reel.likes.length}</span>
              </button>

              {/* Views */}
              <div className="flex flex-col items-center gap-1">
                <div className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                  <Eye className="w-5 h-5 text-white" />
                </div>
                <span className="text-white text-[10px] font-bold drop-shadow">{reel.views}</span>
              </div>

              {/* Share */}
              <button
                onClick={(e) => { e.stopPropagation(); handleShare(); }}
                className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                  <Share2 className="w-5 h-5 text-white" />
                </div>
                <span className="text-white text-[10px] font-bold drop-shadow">{t.share}</span>
              </button>
            </div>
          )}
        </div>
      ))}

      {/* Navigation hints */}
      {currentIndex > 0 && (
        <button
          onClick={() => setCurrentIndex(prev => prev - 1)}
          className="absolute top-4 left-1/2 -translate-x-1/2 z-20 text-white/40"
        >
          <ChevronUp className="w-6 h-6" />
        </button>
      )}
      {currentIndex < reels.length - 1 && (
        <button
          onClick={() => setCurrentIndex(prev => prev + 1)}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 text-white/40 animate-bounce"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
      )}

      {/* Upload FAB */}
      <button
        onClick={onUploadPress}
        className="absolute top-4 right-4 z-20 bg-primary text-primary-foreground px-4 py-2 rounded-full font-['Rajdhani'] font-bold text-sm shadow-lg shadow-primary/25 active:scale-95 transition-transform flex items-center gap-1.5"
      >
        <Play className="w-3.5 h-3.5" /> {t.uploadReel}
      </button>

      {/* Reel counter */}
      <div className="absolute top-4 left-4 z-20 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1">
        <span className="text-white text-xs font-semibold">{currentIndex + 1}/{reels.length}</span>
      </div>
    </div>
  );
}
