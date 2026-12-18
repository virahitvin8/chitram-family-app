import {
  Smartphone,
  Tv,
  Cloud,
  GitBranch,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  Download,
} from 'lucide-react';

export default function HowItWorksPage() {
  return (
    <div className="space-y-8 pb-8 max-w-5xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F4F4F6]">
          How FamilyPlayer Works
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-1">
          Visual architecture map, User Guide, and Admin Guide — all in one place.
        </p>
      </div>

      {/* Interactive Visual Architecture Flow */}
      <section className="rounded-3xl bg-[#16161D] border border-[#272733] p-6 space-y-5">
        <h2 className="text-lg font-extrabold text-[#F4F4F6]">
          1. System Architecture (Zero Server Bottlenecks)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-center text-center">
          <div className="rounded-2xl bg-[#0B0B0F] border border-[#3B82F6]/40 p-4 space-y-1.5">
            <Smartphone className="w-8 h-8 text-[#3B82F6] mx-auto" />
            <p className="font-bold text-sm text-white">Phones & Tablets</p>
            <p className="text-[11px] text-[#A1A1AA]">Android APK + PWA</p>
          </div>

          <ArrowRight className="w-6 h-6 text-[#A1A1AA] mx-auto hidden md:block" />

          <div className="rounded-2xl bg-[#0B0B0F] border border-[#22C55E]/40 p-4 space-y-1.5">
            <Cloud className="w-8 h-8 text-[#22C55E] mx-auto" />
            <p className="font-bold text-sm text-white">Supabase Metadata</p>
            <p className="text-[11px] text-[#A1A1AA]">Chat, TV Codes, Vault Links</p>
          </div>

          <ArrowRight className="w-6 h-6 text-[#A1A1AA] mx-auto hidden md:block" />

          <div className="rounded-2xl bg-[#0B0B0F] border border-[#E50914]/40 p-4 space-y-1.5">
            <Tv className="w-8 h-8 text-[#E50914] mx-auto" />
            <p className="font-bold text-sm text-white">Direct Streaming</p>
            <p className="text-[11px] text-[#A1A1AA]">No Video Proxying</p>
          </div>
        </div>
      </section>

      {/* OTA Pipeline Diagram */}
      <section className="rounded-3xl bg-[#16161D] border border-[#272733] p-6 space-y-5">
        <h2 className="text-lg font-extrabold text-[#F4F4F6]">
          2. Automatic Git → Phone OTA Update Flow
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#0B0B0F] border border-[#272733] p-4 space-y-2">
            <GitBranch className="w-7 h-7 text-[#F59E0B]" />
            <h3 className="font-bold text-[#F4F4F6]">Step 1: Push to GitHub</h3>
            <p className="text-xs text-[#A1A1AA]">
              Every push to <code>main</code> triggers GitHub Actions to build Vite + Capacitor.
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B0B0F] border border-[#272733] p-4 space-y-2">
            <Download className="w-7 h-7 text-[#3B82F6]" />
            <h3 className="font-bold text-[#F4F4F6]">Step 2: OTA Zip & APK</h3>
            <p className="text-xs text-[#A1A1AA]">
              Publishes <code>familyplayer-ota-bundle.zip</code> + <code>ota-manifest.json</code> to GitHub Pages and signs the APK.
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B0B0F] border border-[#272733] p-4 space-y-2">
            <Smartphone className="w-7 h-7 text-[#22C55E]" />
            <h3 className="font-bold text-[#F4F4F6]">Step 3: Auto Update</h3>
            <p className="text-xs text-[#A1A1AA]">
              Phones pull the new web bundle automatically on launch/resume without reinstalling the APK.
            </p>
          </div>
        </div>
      </section>

      {/* User & Admin Guides */}
      <div className="grid md:grid-cols-2 gap-4">
        <section className="rounded-3xl bg-[#16161D] border border-[#272733] p-6 space-y-3">
          <h2 className="text-lg font-extrabold text-[#F4F4F6] flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-[#3B82F6]" />
            Family User Guide
          </h2>
          <ul className="text-sm text-[#A1A1AA] space-y-2 list-disc pl-5">
            <li><strong>First Open:</strong> Just type your name and jump straight into Home.</li>
            <li><strong>Live TV:</strong> Swipe up/down to zap channels, or tap <strong>Channels</strong> for the visual grid.</li>
            <li><strong>Family Chat:</strong> Open <strong>Family Group</strong> for everyone, or tap a name for private 1-on-1 DMs. Send text, photos, voice notes, or share movies/TV directly.</li>
            <li><strong>TV Connect:</strong> Open FamilyPlayer on TV to see a 6-digit number, then type that number on your phone to cast & remote-control!</li>
          </ul>
        </section>

        <section className="rounded-3xl bg-[#16161D] border border-[#272733] p-6 space-y-3">
          <h2 className="text-lg font-extrabold text-[#F4F4F6] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#22C55E]" />
            Admin Quick Guide
          </h2>
          <ul className="text-sm text-[#A1A1AA] space-y-2 list-disc pl-5">
            <li>Open the <strong>Admin</strong> tab and unlock with your Admin Password.</li>
            <li><strong>Broadcast:</strong> Send a banner announcement to every family device at once.</li>
            <li><strong>Vault & IPTV:</strong> Delete outdated links or add new custom <code>.m3u</code> / <code>.m3u8</code> playlists.</li>
            <li><strong>Security:</strong> Change your Admin Password anytime inside Admin Dashboard.</li>
            <li><strong>Updates:</strong> Check live GitHub OTA version status with one tap.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
