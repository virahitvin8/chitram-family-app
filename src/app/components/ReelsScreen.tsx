import { useState, useRef, useEffect, useCallback } from "react";
import {
  Heart, Eye, Music2, Share2, Play, ChevronUp, ChevronDown
} from "lucide-react";
import { useLang } from "../hooks";
import { getFamilyColorHex } from "../constants";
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
  const [paused, setPaused] = useState(false);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  // Adjust video refs size dynamically
  useEffect(() => {
    videoRefs.current = videoRefs.current.slice(0, reels.length);
  }, [reels]);

  // Play current video, pause all others
  useEffect(() => {
    if (reels.length === 0) return;
    videoRefs.current.forEach((v, i) => {
      if (!v) return;
      if (i === currentIndex) {
        v.play().catch(() => {});
        onView(reels[i].id);
        setPaused(false);
      } else {
        v.pause();
        v.currentTime = 0;
      }
    });
  }, [currentIndex, reels, onView]);

  // Handle scroll to determine active index
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const index = Math.round(container.scrollTop / container.clientHeight);
    if (index !== currentIndex && index >= 0 && index < reels.length) {
      setCurrentIndex(index);
    }
  }, [currentIndex, reels.length]);

  // Double tap to like
  const lastTap = useRef(0);
  const handleDoubleTap = useCallback((reelId: string) => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      onLike(reelId);
      setLikeAnimations(prev => ({ ...prev, [reelId]: true }));
      setTimeout(() => {
        setLikeAnimations(prev => ({ ...prev, [reelId]: false }));
      }, 800);
    }
    lastTap.current = now;
  }, [onLike]);

  // Toggle play/pause
  const togglePlayPause = useCallback((index: number) => {
    const v = videoRefs.current[index];
    if (!v) return;
    if (v.paused) {
      v.play();
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
  }, []);

  const handleShare = useCallback(async (reel: Reel) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Chitram Reel",
          text: reel.caption || "Check out this reel!",
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert(t.copied);
      }
    } catch {}
  }, [t.copied]);

  if (reels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-6">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
          <span className="text-4xl">🎬</span>
        </div>
        <p className="text-foreground font-['Rajdhani'] font-bold text-xl">{t.noReels}</p>
        <p className="text-muted-foreground text-sm">{t.noReelsSub}</p>
        <button
          onClick={onUploadPress}
          className="mt-2 px-6 py-3 bg-primary text-primary-foreground rounded-2xl font-['Rajdhani'] font-bold text-base tracking-wide flex items-center gap-2 shadow-lg shadow-primary/25"
        >
          <PlusCircle className="w-5 h-5" /> Create Reel
        </button>
      </div>
    );
  }

  const PlusCircle = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={className}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
  );

  return (
    <div className="relative w-full h-full bg-black">
      {/* Scroll Snapping Container */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="w-full h-full overflow-y-scroll snap-y snap-mandatory scrollbar-none flex flex-col"
        style={{ scrollBehavior: "smooth" }}
      >
        {reels.map((reel, i) => (
          <div
            key={reel.id}
            onClick={() => handleDoubleTap(reel.id)}
            className="w-full h-full snap-start snap-always relative flex-shrink-0 flex items-center justify-center bg-black"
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
              onClick={(e) => {
                e.stopPropagation();
                togglePlayPause(i);
              }}
            />

            {/* Gradient overlays */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80 pointer-events-none" />

            {/* Paused indicator */}
            {paused && i === currentIndex && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <div className="w-16 h-16 bg-black/40 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <Play className="w-8 h-8 text-white ml-1 fill-white" />
                </div>
              </div>
            )}

            {/* Like heart splash animation */}
            {likeAnimations[reel.id] && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                <Heart className="w-24 h-24 text-red-500 fill-red-500 animate-ping" style={{ animationDuration: "0.6s" }} />
              </div>
            )}

            {/* Template overlay text */}
            {reel.template === "bold" && reel.caption && (
              <div className="absolute top-1/3 left-4 right-4 pointer-events-none z-10">
                <p className="text-white font-['Rajdhani'] font-bold text-4xl text-center drop-shadow-lg"
                  style={{ textShadow: "0 2px 20px rgba(0,0,0,0.8)" }}>
                  {reel.caption}
                </p>
              </div>
            )}
            {reel.template === "subtitle" && reel.caption && (
              <div className="absolute bottom-32 left-4 right-4 pointer-events-none z-10">
                <div className="bg-black/50 backdrop-blur-sm rounded-lg px-4 py-2 mx-auto max-w-[80%]">
                  <p className="text-white text-center text-sm">{reel.caption}</p>
                </div>
              </div>
            )}

            {/* Bottom metadata */}
            <div className="absolute bottom-6 left-4 right-16 z-10 pointer-events-none">
              {/* Creator details */}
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

              {/* Caption */}
              {reel.caption && reel.template !== "bold" && reel.template !== "subtitle" && (
                <p className="text-white text-sm mb-2 drop-shadow-lg line-clamp-3">{reel.caption}</p>
              )}

              {/* Music */}
              {reel.song_name && (
                <div className="flex items-center gap-2 mt-1">
                  <Music2 className="w-3.5 h-3.5 text-white/70" />
                  <p className="text-white/70 text-xs truncate">♫ {reel.song_name}</p>
                </div>
              )}
            </div>

            {/* Right side actions */}
            <div className="absolute right-3 bottom-24 flex flex-col items-center gap-5 z-20">
              {/* Like Button */}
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

              {/* Views count */}
              <div className="flex flex-col items-center gap-1">
                <div className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                  <Eye className="w-5 h-5 text-white" />
                </div>
                <span className="text-white text-[10px] font-bold drop-shadow">{reel.views}</span>
              </div>

              {/* Share button */}
              <button
                onClick={(e) => { e.stopPropagation(); handleShare(reel); }}
                className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
              >
                <div className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center">
                  <Share2 className="w-5 h-5 text-white" />
                </div>
                <span className="text-white text-[10px] font-bold drop-shadow">{t.share}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Up & Down arrow cues */}
      {currentIndex > 0 && (
        <button
          onClick={() => {
            containerRef.current?.scrollTo({ top: (currentIndex - 1) * containerRef.current.clientHeight });
          }}
          className="absolute top-4 left-1/2 -translate-x-1/2 z-20 text-white/40 active:text-white"
        >
          <ChevronUp className="w-6 h-6" />
        </button>
      )}
      {currentIndex < reels.length - 1 && (
        <button
          onClick={() => {
            containerRef.current?.scrollTo({ top: (currentIndex + 1) * containerRef.current.clientHeight });
          }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 text-white/40 active:text-white animate-bounce"
        >
          <ChevronDown className="w-6 h-6" />
        </button>
      )}

      {/* Reel counter badge */}
      <div className="absolute top-4 left-4 z-20 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1">
        <span className="text-white text-xs font-semibold">{currentIndex + 1}/{reels.length}</span>
      </div>
    </div>
  );
}
