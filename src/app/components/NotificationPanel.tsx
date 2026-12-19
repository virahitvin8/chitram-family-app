import React, { useState } from "react";
import { Bell, Check, Trash2, X, MessageSquare, Film, Users, ExternalLink } from "lucide-react";
import { useLang } from "../hooks";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  type: "chat" | "movie" | "update" | "system";
  linkId?: string;
}

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAsRead: (id: string) => void;
  onClearAll: () => void;
  onSelectNotification?: (item: NotificationItem) => void;
}

export default function NotificationPanel({
  isOpen,
  onClose,
  notifications,
  onMarkAsRead,
  onClearAll,
  onSelectNotification,
}: NotificationPanelProps) {
  const { lang, t } = useLang();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  if (!isOpen) return null;

  const filtered = notifications.filter((n) => (filter === "unread" ? !n.read : true));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div className="w-full max-w-md bg-[#16161D] border-l border-border flex flex-col h-full shadow-2xl animate-slideLeft">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between bg-card">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-foreground text-lg">
                {lang === "te" ? "ప్రకటనలు" : "Notifications"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {notifications.filter((n) => !n.read).length} {lang === "te" ? "చూడనివి" : "unread"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {notifications.length > 0 && (
              <button
                onClick={onClearAll}
                className="text-xs text-muted-foreground hover:text-destructive transition-colors px-2.5 py-1 rounded-lg border border-border hover:border-destructive/30"
                title={lang === "te" ? "అన్నీ తొలగించు" : "Clear All"}
              >
                <Trash2 className="w-3.5 h-3.5 inline mr-1" />
                {lang === "te" ? "తొలగించు" : "Clear"}
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex border-b border-border px-4 py-2 bg-secondary/30 gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === "all"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            {lang === "te" ? "అన్నీ" : "All"} ({notifications.length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === "unread"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            {lang === "te" ? "చూడనివి" : "Unread"} ({notifications.filter((n) => !n.read).length})
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-3 text-muted-foreground">
                <Bell className="w-8 h-8 opacity-40" />
              </div>
              <p className="font-semibold text-foreground text-sm">
                {lang === "te" ? "కొత్త ప్రకటనలు లేవు" : "No notifications yet"}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mt-1">
                {lang === "te"
                  ? "కుటుంబ చాట్ సందేశాలు మరియు కొత్త సినిమా అప్‌డేట్‌లు ఇక్కడ కనిపిస్తాయి."
                  : "Chat messages, movie requests and family updates will appear here."}
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const timeStr = new Date(item.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              });
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    onMarkAsRead(item.id);
                    if (onSelectNotification) onSelectNotification(item);
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex gap-3 relative group ${
                    item.read
                      ? "bg-card/40 border-border hover:border-border/80"
                      : "bg-secondary/60 border-primary/40 shadow-sm"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      item.type === "chat"
                        ? "bg-blue-500/15 text-blue-400"
                        : item.type === "movie"
                        ? "bg-amber-500/15 text-amber-400"
                        : "bg-emerald-500/15 text-emerald-400"
                    }`}
                  >
                    {item.type === "chat" ? (
                      <MessageSquare className="w-5 h-5" />
                    ) : item.type === "movie" ? (
                      <Film className="w-5 h-5" />
                    ) : (
                      <Users className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="font-semibold text-sm text-foreground truncate">
                        {item.title}
                      </h4>
                      <span className="text-[10px] text-muted-foreground shrink-0">{timeStr}</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                      {item.message}
                    </p>
                  </div>
                  {!item.read && (
                    <span className="w-2.5 h-2.5 rounded-full bg-primary absolute top-3.5 right-3.5 ring-4 ring-[#16161D]" />
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 border-t border-border bg-card/50 text-center">
          <p className="text-[11px] text-muted-foreground">
            {lang === "te"
              ? "చిత్రం కుటుంబ నోటిఫికేషన్ వ్యవస్థ v2.0"
              : "FamilyPlayer Live Notification Hub v2.0"}
          </p>
        </div>
      </div>
    </div>
  );
}
