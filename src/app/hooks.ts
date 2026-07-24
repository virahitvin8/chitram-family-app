import { useState, useContext, useEffect, useCallback, useRef, createContext } from "react";
import { supabase } from "@/lib/supabase";
import type { Lang, Strings, PlaybackProgress, ChatMessage, Reel } from "./types";
import { STRINGS, LS_LANG, uid } from "./constants";

// ─── Language Context ─────────────────────────────────────────────────────────

export const LangContext = createContext<{ lang: Lang; t: Strings; setLang: (l: Lang) => void }>({
  lang: "en", t: STRINGS.en, setLang: () => {},
});

export function useLang() { return useContext(LangContext); }

// ─── useLocalStorage ──────────────────────────────────────────────────────────

export function useLocalStorage<T>(key: string, defaultVal: T): [T, (v: T) => void] {
  const [val, setVal] = useState<T>(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : defaultVal; }
    catch { return defaultVal; }
  });
  const set = (v: T) => { setVal(v); localStorage.setItem(key, JSON.stringify(v)); };
  return [val, set];
}

// ─── usePlaybackProgress ──────────────────────────────────────────────────────

export function usePlaybackProgress(userName: string) {
  const [progress, setProgress] = useState<PlaybackProgress[]>([]);

  useEffect(() => {
    if (!userName) return;
    const fetch = async () => {
      try {
        const { data } = await supabase
          .from("playback_progress")
          .select("*")
          .eq("user_name", userName)
          .order("last_watched", { ascending: false });
        if (data) setProgress(data as PlaybackProgress[]);
      } catch {}
    };
    fetch();
  }, [userName]);

  const saveProgress = useCallback(async (movieId: string, seconds: number, duration: number | null) => {
    if (!userName || seconds < 5) return; // don't save if watched less than 5 seconds
    const id = `${userName}_${movieId}`;
    const entry: PlaybackProgress = {
      id,
      user_name: userName,
      movie_id: movieId,
      progress_seconds: seconds,
      duration_seconds: duration,
      last_watched: Date.now(),
    };
    setProgress(prev => {
      const idx = prev.findIndex(p => p.movie_id === movieId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = entry;
        return next;
      }
      return [entry, ...prev];
    });
    try {
      await supabase.from("playback_progress").upsert(entry, { onConflict: "id" });
    } catch {}
  }, [userName]);

  const getProgress = useCallback((movieId: string): PlaybackProgress | null => {
    return progress.find(p => p.movie_id === movieId) || null;
  }, [progress]);

  const clearProgress = useCallback(async (movieId: string) => {
    const id = `${userName}_${movieId}`;
    setProgress(prev => prev.filter(p => p.movie_id !== movieId));
    try { await supabase.from("playback_progress").delete().eq("id", id); } catch {}
  }, [userName]);

  return { progress, saveProgress, getProgress, clearProgress };
}

// ─── useChat ──────────────────────────────────────────────────────────────────

export function useChat(userName: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const { data } = await supabase
          .from("chat_messages")
          .select("*")
          .order("timestamp", { ascending: true })
          .limit(500);
        if (data) setMessages(data as ChatMessage[]);
      } catch {}
      setLoading(false);
    };
    fetchMessages();

    // Real-time subscription
    channelRef.current = supabase
      .channel("chat-realtime")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (payload) => {
        const newMsg = payload.new as ChatMessage;
        setMessages(prev => {
          if (prev.some(m => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
      })
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, []);

  const sendMessage = useCallback(async (text: string, replyTo?: string) => {
    if (!text.trim() && !replyTo) return;
    const msg: ChatMessage = {
      id: uid(),
      sender_name: userName,
      message: text.trim(),
      media_url: null,
      media_type: null,
      timestamp: Date.now(),
      reply_to: replyTo || null,
    };
    // Optimistic update
    setMessages(prev => [...prev, msg]);
    try {
      await supabase.from("chat_messages").insert(msg);
    } catch {}
  }, [userName]);

  const sendMedia = useCallback(async (url: string, type: "image" | "video" | "audio", caption?: string) => {
    const msg: ChatMessage = {
      id: uid(),
      sender_name: userName,
      message: caption || null,
      media_url: url,
      media_type: type,
      timestamp: Date.now(),
      reply_to: null,
    };
    setMessages(prev => [...prev, msg]);
    try {
      await supabase.from("chat_messages").insert(msg);
    } catch {}
  }, [userName]);

  return { messages, loading, sendMessage, sendMedia };
}

// ─── useReels ─────────────────────────────────────────────────────────────────

export function useReels(userName: string) {
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReels = useCallback(async () => {
    try {
      const { data } = await supabase
        .from("reels")
        .select("*")
        .order("created_at", { ascending: false });
      if (data) setReels(data as Reel[]);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchReels();

    const channel = supabase
      .channel("reels-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "reels" }, () => {
        fetchReels();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchReels]);

  const likeReel = useCallback(async (reelId: string) => {
    setReels(prev => prev.map(r => {
      if (r.id !== reelId) return r;
      const liked = r.likes.includes(userName);
      return { ...r, likes: liked ? r.likes.filter(n => n !== userName) : [...r.likes, userName] };
    }));
    try {
      const reel = reels.find(r => r.id === reelId);
      if (!reel) return;
      const liked = reel.likes.includes(userName);
      const newLikes = liked ? reel.likes.filter(n => n !== userName) : [...reel.likes, userName];
      await supabase.from("reels").update({ likes: newLikes }).eq("id", reelId);
    } catch {}
  }, [userName, reels]);

  const incrementViews = useCallback(async (reelId: string) => {
    try {
      const reel = reels.find(r => r.id === reelId);
      if (!reel) return;
      await supabase.from("reels").update({ views: (reel.views || 0) + 1 }).eq("id", reelId);
    } catch {}
  }, [reels]);

  const uploadReel = useCallback(async (reel: Reel) => {
    setReels(prev => [reel, ...prev]);
    try {
      await supabase.from("reels").insert(reel);
    } catch {}
  }, []);

  const deleteReel = useCallback(async (reelId: string) => {
    setReels(prev => prev.filter(r => r.id !== reelId));
    try {
      await supabase.from("reels").delete().eq("id", reelId);
    } catch {}
  }, []);

  return { reels, loading, likeReel, incrementViews, uploadReel, deleteReel, refetch: fetchReels };
}

// ─── useAppUpdate ─────────────────────────────────────────────────────────────

export function useAppUpdate(currentVersion: string) {
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    const check = async () => {
      try {
        const { data: vData } = await supabase
          .from("app_config")
          .select("value")
          .eq("key", "latest_version")
          .single();
        const { data: uData } = await supabase
          .from("app_config")
          .select("value")
          .eq("key", "apk_download_url")
          .single();

        if (vData) {
          setLatestVersion(vData.value);
          setUpdateAvailable(vData.value !== currentVersion);
        }
        if (uData) setDownloadUrl(uData.value);
      } catch {}
    };
    check();
  }, [currentVersion]);

  return { latestVersion, downloadUrl, updateAvailable };
}
