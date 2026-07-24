import { Film, PlayCircle, PlusCircle, MessageSquare, CircleUser } from "lucide-react";
import { useLang } from "../hooks";
import type { AppScreen } from "../types";

interface BottomNavProps {
  active: AppScreen;
  onChange: (screen: AppScreen) => void;
  onCreateClick: () => void;
  chatBadge?: number;
}

export default function BottomNav({ active, onChange, onCreateClick, chatBadge }: BottomNavProps) {
  const { t } = useLang();

  const items = [
    { id: "home" as AppScreen,      icon: Film,           label: t.home },
    { id: "reels" as AppScreen,     icon: PlayCircle,     label: t.reels },
    { id: "create" as AppScreen,    icon: PlusCircle,     label: "Create", isAction: true },
    { id: "chat" as AppScreen,      icon: MessageSquare,  label: t.chat,      badge: chatBadge },
    { id: "profile" as AppScreen,   icon: CircleUser,     label: t.profile },
  ];

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40">
      {/* Glassmorphism background */}
      <div className="relative mx-2 mb-2 rounded-2xl overflow-hidden">
        <div className="absolute inset-0 bg-[#0d1230]/90 backdrop-blur-xl border border-border/50 rounded-2xl" />

        <div className="relative flex justify-around items-center h-16 px-1">
          {items.map((item) => {
            const isActive = active === item.id;
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.isAction) {
                    onCreateClick();
                  } else {
                    onChange(item.id);
                  }
                }}
                className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all active:scale-90 ${
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {/* Active glow */}
                {isActive && !item.isAction && (
                  <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary rounded-full shadow-[0_0_8px_rgba(240,180,41,0.6)]" />
                )}

                <div className="relative">
                  <Icon className={`w-5 h-5 transition-all ${isActive ? "scale-110" : ""} ${item.isAction ? "text-amber-500 w-6 h-6" : ""}`}
                    strokeWidth={isActive ? 2.5 : 2} />

                  {/* Badge */}
                  {item.badge && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1 leading-none shadow-md shadow-red-500/30">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </div>

                <span className={`text-[9px] font-bold tracking-wide transition-all ${
                  isActive ? "text-primary" : ""
                }`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
