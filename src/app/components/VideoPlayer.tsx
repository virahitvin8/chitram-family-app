import { useState, useRef, useEffect, useCallback } from "react";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize,
  SkipBack, SkipForward, Lock, Unlock, PictureInPicture2,
  RotateCcw, X, Gauge, Tv, Sun
} from "lucide-react";
import { formatTime } from "../constants";
import { useLang } from "../hooks";
import type { PlaybackProgress } from "../types";

interface VideoPlayerProps {
  videoUrl: string;
  movieTitle: string;
  poster?: string;
  savedProgress: PlaybackProgress | null;
  onSaveProgress: (seconds: number, duration: number | null) => void;
  onClearProgress: () => void;
  onClose: () => void;
}

export default function VideoPlayer({
  videoUrl, movieTitle, poster, savedProgress,
  onSaveProgress, onClearProgress, onClose,
}: VideoPlayerProps) {
  const { t } = useLang();
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressInterval = useRef<ReturnType<typeof setInterval>>();
  const hideTimer = useRef<ReturnType<typeof setTimeout>>();

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [locked, setLocked] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Aspect ratio state: "contain" | "cover" | "fill"
  const [aspectRatio, setAspectRatio] = useState<"contain" | "cover" | "fill">("contain");
  const [showAspectMenu, setShowAspectMenu] = useState(false);

  // Seek overlays
  const [seekOverlay, setSeekOverlay] = useState<{ show: boolean; type: "forward" | "backward" }>({ show: false, type: "forward" });

  // Swipe gesture variables
  const [gestureIndicator, setGestureIndicator] = useState<{ show: boolean; type: "volume" | "brightness"; value: number } | null>(null);
  const [brightness, setBrightness] = useState(1); // 0 to 1

  // Show resume prompt if saved progress exists
  useEffect(() => {
    if (savedProgress && savedProgress.progress_seconds > 10) {
      setShowResumePrompt(true);
    }
  }, [savedProgress]);

  // Auto-save progress every 5 seconds
  useEffect(() => {
    progressInterval.current = setInterval(() => {
      const v = videoRef.current;
      if (v && !v.paused && v.currentTime > 5) {
        onSaveProgress(v.currentTime, v.duration || null);
      }
    }, 5000);
    return () => { if (progressInterval.current) clearInterval(progressInterval.current); };
  }, [onSaveProgress]);

  // Auto-hide controls after 3 seconds
  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (!locked) {
      hideTimer.current = setTimeout(() => setShowControls(false), 3000);
    }
  }, [locked]);

  // Show controls on mouse move
  useEffect(() => {
    const handleMouseMove = () => {
      if (!locked) {
        resetHideTimer();
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [locked, resetHideTimer]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play().catch(() => {}); setPlaying(true); }
    else { v.pause(); setPlaying(false); }
    resetHideTimer();
  }, [resetHideTimer]);

  const seek = useCallback((seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + seconds));
    resetHideTimer();
  }, [resetHideTimer]);

  const seekTo = useCallback((seconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = seconds;
    resetHideTimer();
  }, [resetHideTimer]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setFullscreen(true);
      } else {
        await document.exitFullscreen();
        setFullscreen(false);
      }
    } catch {}
    resetHideTimer();
  }, [resetHideTimer]);

  const togglePiP = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await v.requestPictureInPicture();
      }
    } catch {}
  }, []);

  const changeSpeed = useCallback((s: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = s;
    setSpeed(s);
    setShowSpeedMenu(false);
    resetHideTimer();
  }, [resetHideTimer]);

  const handleResume = useCallback(() => {
    setShowResumePrompt(false);
    if (savedProgress && videoRef.current) {
      videoRef.current.currentTime = savedProgress.progress_seconds;
    }
    videoRef.current?.play().catch(() => {});
    setPlaying(true);
    resetHideTimer();
  }, [savedProgress, resetHideTimer]);

  const handleStartOver = useCallback(() => {
    setShowResumePrompt(false);
    onClearProgress();
    if (videoRef.current) videoRef.current.currentTime = 0;
    videoRef.current?.play().catch(() => {});
    setPlaying(true);
    resetHideTimer();
  }, [onClearProgress, resetHideTimer]);

  const handleClose = useCallback(() => {
    const v = videoRef.current;
    if (v && v.currentTime > 5) {
      onSaveProgress(v.currentTime, v.duration || null);
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [onSaveProgress, onClose]);

  // Touch/click handler for controls toggle
  const handleContainerTap = useCallback(() => {
    if (locked) return;
    if (showControls) {
      setShowControls(false);
      setShowSpeedMenu(false);
      setShowAspectMenu(false);
    } else {
      resetHideTimer();
    }
  }, [locked, showControls, resetHideTimer]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showResumePrompt || error) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        seek(-10);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        seek(10);
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        const v = videoRef.current;
        if (v) {
          v.volume = Math.min(1, v.volume + 0.1);
          setVolume(v.volume);
        }
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        const v = videoRef.current;
        if (v) {
          v.volume = Math.max(0, v.volume - 0.1);
          setVolume(v.volume);
        }
      } else if (e.code === "KeyF") {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay, seek, toggleFullscreen, showResumePrompt, error]);

  // Swipe gesture handling (volume + brightness)
  const touchStart = useRef<{ x: number; y: number; time: number; val: number; side: "left" | "right" } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (locked) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;
    const side = x < rect.width / 2 ? "left" : "right";

    touchStart.current = {
      x,
      y,
      time: Date.now(),
      side,
      val: side === "left" ? brightness : volume,
    };
  }, [locked, brightness, volume]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (locked || !touchStart.current) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const dy = touchStart.current.y - e.touches[0].clientY;
    const pct = dy / rect.height; // Percentage of height dragged

    if (touchStart.current.side === "left") {
      // Adjust brightness
      const nextB = Math.max(0.1, Math.min(1, touchStart.current.val + pct));
      setBrightness(nextB);
      setGestureIndicator({ show: true, type: "brightness", value: nextB });
    } else {
      // Adjust volume
      const v = videoRef.current;
      if (v) {
        const nextV = Math.max(0, Math.min(1, touchStart.current.val + pct));
        v.volume = nextV;
        setVolume(nextV);
        setGestureIndicator({ show: true, type: "volume", value: nextV });
      }
    }
  }, [locked]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    setGestureIndicator(null);
    if (locked || !touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    const dt = Date.now() - touchStart.current.time;

    if (dt < 300 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) {
      // Horizontal swipe — seek
      seek(dx > 0 ? 10 : -10);
    }
    touchStart.current = null;
  }, [locked, seek]);

  // Double tap to seek with indicator
  const lastTap = useRef<{ time: number; x: number }>({ time: 0, x: 0 });
  const handleDoubleTap = useCallback((e: React.MouseEvent) => {
    const now = Date.now();
    if (now - lastTap.current.time < 300) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const x = e.clientX - rect.left;
        if (x < rect.width / 3) {
          seek(-10);
          setSeekOverlay({ show: true, type: "backward" });
          setTimeout(() => setSeekOverlay(p => ({ ...p, show: false })), 600);
        } else if (x > rect.width * 2 / 3) {
          seek(10);
          setSeekOverlay({ show: true, type: "forward" });
          setTimeout(() => setSeekOverlay(p => ({ ...p, show: false })), 600);
        } else {
          togglePlay();
        }
      }
    }
    lastTap.current = { time: now, x: e.clientX };
  }, [seek, togglePlay]);

  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
  const aspectRatios = [
    { id: "contain", label: "Fit (Contain)" },
    { id: "cover", label: "Crop (Cover)" },
    { id: "fill", label: "Stretch (Fill)" },
  ] as const;

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-[100] bg-black flex items-center justify-center select-none ${
        showControls ? "cursor-default" : "cursor-none"
      }`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={handleDoubleTap}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        src={videoUrl}
        poster={poster}
        className={`w-full h-full transition-all ${
          aspectRatio === "contain"
            ? "object-contain"
            : aspectRatio === "cover"
            ? "object-cover"
            : "object-fill"
        }`}
        playsInline
        preload="auto"
        onTimeUpdate={() => {
          const v = videoRef.current;
          if (v) setCurrentTime(v.currentTime);
        }}
        onDurationChange={() => {
          const v = videoRef.current;
          if (v) setDuration(v.duration);
        }}
        onProgress={() => {
          const v = videoRef.current;
          if (v && v.buffered.length > 0) {
            setBuffered(v.buffered.end(v.buffered.length - 1));
          }
        }}
        onWaiting={() => setLoading(true)}
        onCanPlay={() => setLoading(false)}
        onError={() => { setError(true); setLoading(false); }}
        onEnded={() => {
          setPlaying(false);
          onClearProgress();
        }}
      />

      {/* Brightness filter overlay */}
      <div
        className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-100"
        style={{ opacity: 1 - brightness }}
      />

      {/* YouTube-style Double Tap seek animations */}
      {seekOverlay.show && (
        <div className={`absolute top-0 bottom-0 w-1/3 flex flex-col items-center justify-center z-10 pointer-events-none bg-white/5 animate-pulse duration-300 ${
          seekOverlay.type === "backward" ? "left-0 rounded-r-[100px]" : "right-0 rounded-l-[100px]"
        }`}>
          <div className="bg-black/65 px-4 py-2.5 rounded-full flex flex-col items-center gap-1">
            {seekOverlay.type === "backward" ? (
              <>
                <SkipBack className="w-5 h-5 text-white animate-bounce" />
                <span className="text-[10px] text-white font-bold">-10s</span>
              </>
            ) : (
              <>
                <SkipForward className="w-5 h-5 text-white animate-bounce" />
                <span className="text-[10px] text-white font-bold">+10s</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Swipe gesture indicator overlay */}
      {gestureIndicator?.show && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-black/75 px-4 py-2.5 rounded-2xl flex items-center gap-2 border border-white/10 shadow-lg">
          {gestureIndicator.type === "volume" ? (
            <Volume2 className="w-4 h-4 text-primary" />
          ) : (
            <Sun className="w-4 h-4 text-primary" />
          )}
          <span className="text-white text-xs font-bold font-mono">
            {Math.round(gestureIndicator.value * 100)}%
          </span>
        </div>
      )}

      {/* Loading spinner */}
      {loading && !showResumePrompt && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="w-12 h-12 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-black/85 backdrop-blur-sm">
          <p className="text-white text-lg font-['Rajdhani'] font-bold mb-2">Cannot play this video</p>
          <p className="text-white/60 text-sm mb-4">The video format may not be supported or the link may be expired.</p>
          <button onClick={handleClose}
            className="px-6 py-2 bg-primary text-primary-foreground rounded-xl font-semibold">
            Go Back
          </button>
        </div>
      )}

      {/* Resume Prompt Overlay */}
      {showResumePrompt && savedProgress && (
        <div className="absolute inset-0 flex items-center justify-center z-30 bg-black/90 backdrop-blur-md">
          <div className="bg-[#0f1225] border border-border rounded-2xl p-6 max-w-xs w-full mx-4 text-center shadow-2xl">
            <div className="w-16 h-16 bg-primary/15 rounded-full flex items-center justify-center mx-auto mb-4 border border-primary/20">
              <Play className="w-8 h-8 text-primary ml-1" />
            </div>
            <h3 className="font-['Rajdhani'] font-bold text-xl text-white mb-1">{movieTitle}</h3>
            <p className="text-muted-foreground text-sm mb-5">
              {t.resumeFrom} {formatTime(savedProgress.progress_seconds)}
              {savedProgress.duration_seconds && (
                <span className="text-white/40"> / {formatTime(savedProgress.duration_seconds)}</span>
              )}
            </p>
            <div className="flex flex-col gap-2.5">
              <button onClick={handleResume}
                className="w-full py-3.5 bg-primary text-primary-foreground rounded-xl font-['Rajdhani'] font-bold text-lg tracking-wide flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-md shadow-primary/20">
                <Play className="w-5 h-5" /> {t.resumeFrom} {formatTime(savedProgress.progress_seconds)}
              </button>
              <button onClick={handleStartOver}
                className="w-full py-3 bg-[#171c3c] text-white rounded-xl font-['Rajdhani'] font-bold text-base tracking-wide flex items-center justify-center gap-2 border border-border active:scale-95 transition-transform">
                <RotateCcw className="w-4 h-4" /> {t.startOver}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Controls Overlay */}
      {showControls && !showResumePrompt && !error && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between" onClick={(e) => { e.stopPropagation(); handleContainerTap(); }}>
          {/* Top gradient + header */}
          <div className="bg-gradient-to-b from-black/85 via-black/40 to-transparent p-4 flex items-center justify-between"
            onClick={(e) => e.stopPropagation()}>
            <button onClick={handleClose} className="w-10 h-10 flex items-center justify-center text-white active:scale-90 transition-transform">
              <X className="w-6 h-6" />
            </button>
            <h4 className="text-white text-sm font-semibold font-['Rajdhani'] truncate mx-3 flex-1 text-center">{movieTitle}</h4>
            <div className="flex items-center gap-1">
              <button onClick={togglePiP} className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-white active:scale-90 transition-transform">
                <PictureInPicture2 className="w-5 h-5" />
              </button>
              <button onClick={() => setLocked(!locked)} className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-white active:scale-90 transition-transform">
                {locked ? <Lock className="w-5 h-5 text-primary" /> : <Unlock className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Center play/pause + seek buttons */}
          <div className="flex items-center justify-center gap-12" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => seek(-10)} className="w-14 h-14 flex items-center justify-center text-white/80 active:text-white active:scale-90 transition-all hover:text-white">
              <SkipBack className="w-8 h-8" />
            </button>
            <button onClick={togglePlay}
              className="w-20 h-20 rounded-full bg-white/10 backdrop-blur-xl flex items-center justify-center text-white active:scale-90 transition-transform border border-white/20 hover:bg-white/20 shadow-lg"
              style={{ width: 78, height: 78 }}>
              {playing ? <Pause className="w-9 h-9" /> : <Play className="w-9 h-9 ml-1" />}
            </button>
            <button onClick={() => seek(10)} className="w-14 h-14 flex items-center justify-center text-white/80 active:text-white active:scale-90 transition-all hover:text-white">
              <SkipForward className="w-8 h-8" />
            </button>
          </div>

          {/* Bottom controls */}
          <div className="bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-6 pt-12"
            onClick={(e) => e.stopPropagation()}>
            {/* Progress bar */}
            <div className="relative w-full h-6 flex items-center mb-3 group cursor-pointer"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = (e.clientX - rect.left) / rect.width;
                seekTo(pct * duration);
              }}>
              <div className="absolute w-full h-1 bg-white/20 rounded-full group-hover:h-1.5 transition-all">
                {/* Buffered */}
                <div className="absolute h-full bg-white/30 rounded-full" style={{ width: `${(buffered / duration) * 100}%` }} />
                {/* Progress */}
                <div className="absolute h-full bg-primary rounded-full" style={{ width: `${(currentTime / duration) * 100}%` }} />
              </div>
              {/* Thumb */}
              <div className="absolute w-3.5 h-3.5 bg-primary rounded-full shadow-md shadow-primary/40 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ left: `calc(${(currentTime / duration) * 100}% - 7px)` }} />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-white text-xs font-mono">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {/* Volume */}
                <button onClick={() => setMuted(!muted)} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white active:scale-90 transition-transform">
                  {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                {/* Speed Selector */}
                <div className="relative">
                  <button onClick={() => { setShowSpeedMenu(!showSpeedMenu); setShowAspectMenu(false); }}
                    className="h-9 px-2 flex items-center justify-center text-white/70 hover:text-white gap-1 active:scale-95 transition-transform">
                    <Gauge className="w-3.5 h-3.5" />
                    <span className="text-[10px] font-bold">{speed}x</span>
                  </button>
                  {showSpeedMenu && (
                    <div className="absolute bottom-full right-0 mb-2 bg-[#0d1230]/95 backdrop-blur-md border border-border rounded-xl overflow-hidden shadow-2xl">
                      {speeds.map(s => (
                        <button key={s} onClick={() => changeSpeed(s)}
                          className={`block w-full px-4 py-2.5 text-xs font-semibold text-left whitespace-nowrap transition-colors ${
                            speed === s ? "text-primary bg-primary/10" : "text-white hover:bg-white/10"
                          }`}>
                          {s}x {s === 1 && "(Normal)"}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {/* Aspect Ratio Switcher */}
                <div className="relative">
                  <button onClick={() => { setShowAspectMenu(!showAspectMenu); setShowSpeedMenu(false); }}
                    className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white active:scale-90 transition-transform">
                    <Tv className="w-4 h-4" />
                  </button>
                  {showAspectMenu && (
                    <div className="absolute bottom-full right-0 mb-2 bg-[#0d1230]/95 backdrop-blur-md border border-border rounded-xl overflow-hidden shadow-2xl">
                      {aspectRatios.map(ar => (
                        <button key={ar.id} onClick={() => { setAspectRatio(ar.id); setShowAspectMenu(false); }}
                          className={`block w-full px-4 py-2.5 text-xs font-semibold text-left whitespace-nowrap transition-colors ${
                            aspectRatio === ar.id ? "text-primary bg-primary/10" : "text-white hover:bg-white/10"
                          }`}>
                          {ar.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {/* Fullscreen */}
                <button onClick={toggleFullscreen} className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white active:scale-90 transition-transform">
                  {fullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Locked overlay */}
      {locked && !showControls && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20">
          <button onClick={() => { setLocked(false); resetHideTimer(); }}
            className="flex items-center gap-2 bg-black/60 backdrop-blur-md text-white/70 rounded-full px-4 py-2 text-xs border border-white/10 shadow-md">
            <Lock className="w-3.5 h-3.5" /> Tap to unlock
          </button>
        </div>
      )}
    </div>
  );
}
