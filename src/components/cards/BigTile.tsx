import type { LucideIcon } from 'lucide-react';

interface BigTileProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  color: string;
  onClick: () => void;
  minimalText?: boolean;
}

export default function BigTile({
  title,
  subtitle,
  icon: Icon,
  color,
  onClick,
  minimalText = false,
}: BigTileProps) {
  return (
    <button
      onClick={onClick}
      className="w-full min-h-[112px] p-5 rounded-3xl border border-[#272733] bg-[#16161D] hover:bg-[#20202A] active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-3 text-center focus-visible:outline focus-visible:outline-3 focus-visible:outline-[#E50914]"
      style={{
        backgroundImage: `linear-gradient(135deg, ${color}22 0%, transparent 70%)`,
      }}
    >
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg"
        style={{ backgroundColor: `${color}28`, color }}
      >
        <Icon className="w-9 h-9" />
      </div>
      <div>
        <div className="text-lg font-extrabold text-[#F4F4F6] leading-tight">{title}</div>
        {!minimalText && subtitle && (
          <div className="text-xs text-[#A1A1AA] mt-1">{subtitle}</div>
        )}
      </div>
    </button>
  );
}
