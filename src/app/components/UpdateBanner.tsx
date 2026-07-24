import { Download, X, Sparkles } from "lucide-react";
import { useLang } from "../hooks";
import { APP_VERSION } from "../constants";

interface UpdateBannerProps {
  latestVersion: string | null;
  downloadUrl: string | null;
  updateAvailable: boolean;
  onDismiss: () => void;
}

export default function UpdateBanner({ latestVersion, downloadUrl, updateAvailable, onDismiss }: UpdateBannerProps) {
  const { t } = useLang();

  if (!updateAvailable) return null;

  const handleUpdate = () => {
    if (downloadUrl) {
      // APK users — open download link
      window.open(downloadUrl, "_blank");
    } else {
      // Web users — just reload
      window.location.reload();
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50 max-w-[430px] mx-auto">
      <div className="mx-3 mt-3 rounded-2xl overflow-hidden">
        <div className="relative bg-gradient-to-r from-primary/20 via-primary/10 to-emerald-500/10 border border-primary/25 backdrop-blur-xl p-3">
          {/* Animated sparkle background */}
          <div className="absolute top-1 right-12 opacity-30">
            <Sparkles className="w-4 h-4 text-primary animate-pulse" />
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/15 rounded-xl flex items-center justify-center flex-shrink-0">
              <Download className="w-5 h-5 text-primary" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-foreground text-sm font-['Rajdhani'] font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                {t.updateAvailable}
              </p>
              <p className="text-muted-foreground text-[10px] mt-0.5">
                v{APP_VERSION} → v{latestVersion} · {t.tapToUpdate}
              </p>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                onClick={handleUpdate}
                className="px-3.5 py-2 bg-primary text-primary-foreground rounded-xl text-xs font-['Rajdhani'] font-bold active:scale-95 transition-transform shadow-md shadow-primary/20"
              >
                Update
              </button>
              <button
                onClick={onDismiss}
                className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
