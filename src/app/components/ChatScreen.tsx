import { useState, useRef, useEffect, useCallback } from "react";
import { Send, Reply, Image as ImageIcon, Smile, ArrowDown, X } from "lucide-react";
import { useLang } from "../hooks";
import { timeAgo, getFamilyColor, getFamilyColorHex, NGRK_FAMILIES } from "../constants";
import type { ChatMessage, User } from "../types";

interface ChatScreenProps {
  user: User;
  messages: ChatMessage[];
  onSend: (text: string, replyTo?: string) => void;
  onSendMedia: (url: string, type: "image" | "video" | "audio", caption?: string) => void;
}

const EMOJI_QUICK = ["😀", "😂", "❤️", "🔥", "👍", "🎬", "🙏", "✨", "😍", "🤣", "👏", "💯"];

function getAvatarBg(name: string): string {
  const color = getFamilyColor(name);
  const map: Record<string, string> = {
    amber: "bg-amber-500/20 text-amber-400",
    emerald: "bg-emerald-500/20 text-emerald-400",
    blue: "bg-blue-500/20 text-blue-400",
    purple: "bg-purple-500/20 text-purple-400",
  };
  return map[color] || "bg-amber-500/20 text-amber-400";
}

function getBubbleBorder(name: string): string {
  const color = getFamilyColor(name);
  const map: Record<string, string> = {
    amber: "border-l-amber-500/40",
    emerald: "border-l-emerald-500/40",
    blue: "border-l-blue-500/40",
    purple: "border-l-purple-500/40",
  };
  return map[color] || "border-l-amber-500/40";
}

function getFamilySurname(name: string): string {
  const lower = name.toLowerCase().trim();
  for (const fam of NGRK_FAMILIES) {
    if (fam.members.some(m => m.toLowerCase() === lower) || lower.includes(fam.surname.toLowerCase())) {
      return fam.surname;
    }
  }
  return "";
}

export default function ChatScreen({ user, messages, onSend, onSendMedia }: ChatScreenProps) {
  const { t } = useLang();
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastMsgCountRef = useRef(messages.length);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (messages.length > lastMsgCountRef.current) {
      const el = scrollRef.current;
      if (el) {
        const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 200;
        if (nearBottom || messages[messages.length - 1]?.sender_name === user.name) {
          el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
        } else {
          setShowScrollBtn(true);
        }
      }
    }
    lastMsgCountRef.current = messages.length;
  }, [messages, user.name]);

  // Scroll tracking
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    setShowScrollBtn(!nearBottom);
  }, []);

  const scrollToBottom = () => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    setShowScrollBtn(false);
  };

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text, replyTo?.id);
    setText("");
    setReplyTo(null);
    setShowEmoji(false);
    inputRef.current?.focus();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      onSendMedia(dataUrl, "image");
    };
    reader.readAsDataURL(file);
  };

  // Group messages by day
  const groupedMessages: { label: string; msgs: ChatMessage[] }[] = [];
  let currentDayLabel = "";
  messages.forEach((msg) => {
    const d = new Date(msg.timestamp);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    if (label !== currentDayLabel) {
      currentDayLabel = label;
      groupedMessages.push({ label, msgs: [] });
    }
    groupedMessages[groupedMessages.length - 1].msgs.push(msg);
  });

  const findMessage = (id: string) => messages.find(m => m.id === id);

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-['Rajdhani'] font-bold text-lg text-foreground flex items-center gap-2">
              💬 {t.chat}
              <span className="text-[10px] font-normal text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                NGRK Family
              </span>
            </h2>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {NGRK_FAMILIES.flatMap(f => f.members).join(" · ")}
            </p>
          </div>
          {/* Online indicator */}
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-[10px] text-emerald-400 font-semibold">{t.online}</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 py-3 space-y-1"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <span className="text-3xl">💬</span>
            </div>
            <p className="text-muted-foreground text-sm font-medium">Start chatting with your family!</p>
            <p className="text-muted-foreground/60 text-xs">Messages are shared with all NGRK family members</p>
          </div>
        ) : (
          groupedMessages.map((group, gi) => (
            <div key={gi}>
              {/* Day separator */}
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-border" />
                <span className="text-[10px] text-muted-foreground font-medium bg-secondary px-3 py-1 rounded-full">
                  {group.label}
                </span>
                <div className="flex-1 h-px bg-border" />
              </div>

              {group.msgs.map((msg, mi) => {
                const isMe = msg.sender_name === user.name;
                const prevMsg = mi > 0 ? group.msgs[mi - 1] : null;
                const showAvatar = !prevMsg || prevMsg.sender_name !== msg.sender_name;
                const repliedMsg = msg.reply_to ? findMessage(msg.reply_to) : null;

                return (
                  <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"} ${showAvatar ? "mt-3" : "mt-0.5"}`}>
                    <div className={`max-w-[80%] ${isMe ? "items-end" : "items-start"}`}>
                      {/* Sender name (for others, only when avatar shown) */}
                      {!isMe && showAvatar && (
                        <div className="flex items-center gap-2 mb-1 ml-1">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${getAvatarBg(msg.sender_name)}`}>
                            {msg.sender_name[0].toUpperCase()}
                          </div>
                          <span className="text-xs font-semibold" style={{ color: getFamilyColorHex(msg.sender_name) }}>
                            {msg.sender_name}
                          </span>
                          <span className="text-[9px] text-muted-foreground/50">{getFamilySurname(msg.sender_name)}</span>
                        </div>
                      )}

                      {/* Message bubble */}
                      <div
                        className={`relative rounded-2xl px-3.5 py-2 text-sm transition-all ${
                          isMe
                            ? "bg-primary/15 text-foreground rounded-br-md border border-primary/20"
                            : `bg-card text-foreground rounded-bl-md border border-border border-l-2 ${getBubbleBorder(msg.sender_name)}`
                        }`}
                        onDoubleClick={() => setReplyTo(msg)}
                      >
                        {/* Reply preview */}
                        {repliedMsg && (
                          <div className="bg-secondary/50 border-l-2 border-primary/30 rounded px-2 py-1 mb-1.5 -mx-1">
                            <p className="text-[10px] font-semibold text-primary/70">{repliedMsg.sender_name}</p>
                            <p className="text-[10px] text-muted-foreground line-clamp-1">
                              {repliedMsg.message || "📷 Image"}
                            </p>
                          </div>
                        )}

                        {/* Media */}
                        {msg.media_url && msg.media_type === "image" && (
                          <img src={msg.media_url} alt="shared" className="rounded-lg max-w-full max-h-48 mb-1" />
                        )}

                        {/* Text */}
                        {msg.message && (
                          <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.message}</p>
                        )}

                        {/* Timestamp */}
                        <p className={`text-[9px] mt-1 ${isMe ? "text-primary/40" : "text-muted-foreground/40"} text-right`}>
                          {timeAgo(msg.timestamp)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Scroll to bottom button */}
      {showScrollBtn && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-24 right-4 z-10 bg-primary text-primary-foreground w-10 h-10 rounded-full flex items-center justify-center shadow-lg shadow-primary/25 active:scale-95 transition-transform"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      )}

      {/* Reply preview bar */}
      {replyTo && (
        <div className="px-4 py-2 bg-card border-t border-border flex items-center gap-3">
          <Reply className="w-4 h-4 text-primary flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-primary">{replyTo.sender_name}</p>
            <p className="text-xs text-muted-foreground line-clamp-1">{replyTo.message || "📷 Image"}</p>
          </div>
          <button onClick={() => setReplyTo(null)} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Emoji quick panel */}
      {showEmoji && (
        <div className="px-4 py-2 bg-card border-t border-border flex flex-wrap gap-2">
          {EMOJI_QUICK.map(e => (
            <button key={e} onClick={() => setText(prev => prev + e)}
              className="text-xl hover:scale-125 transition-transform active:scale-90">
              {e}
            </button>
          ))}
        </div>
      )}

      {/* Input bar */}
      <div className="sticky bottom-0 bg-background border-t border-border px-3 py-2.5 flex items-center gap-2">
        <button onClick={() => setShowEmoji(!showEmoji)}
          className="w-9 h-9 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary transition-colors">
          <Smile className="w-5 h-5" />
        </button>

        <label className="w-9 h-9 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary transition-colors cursor-pointer">
          <ImageIcon className="w-5 h-5" />
          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        </label>

        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder={t.typeMessage}
          className="flex-1 bg-secondary border border-border rounded-full px-4 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
        />

        <button
          onClick={handleSend}
          disabled={!text.trim()}
          className="w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center disabled:opacity-30 active:scale-90 transition-transform shadow-md shadow-primary/20"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
