import { useEffect } from "react";

interface SplashScreenProps {
  onFinish: () => void;
}

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  useEffect(() => {
    // End the splash screen after the cinematic finishes (~4.0 seconds)
    const timer = setTimeout(onFinish, 4200);

    // Run the Web Audio synthesizer sting
    let audioCtx: AudioContext | null = null;
    const playSting = () => {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        audioCtx = new AudioContextClass();
        const now = audioCtx.currentTime;

        const master = audioCtx.createGain();
        master.gain.value = 0.9;
        master.connect(audioCtx.destination);

        // Convolution Reverb tail (depth simulation)
        const makeReverbImpulse = (ctx: AudioContext, seconds: number, decay: number) => {
          const rate = ctx.sampleRate;
          const length = rate * seconds;
          const impulse = ctx.createBuffer(2, length, rate);
          for (let ch = 0; ch < 2; ch++) {
            const data = impulse.getChannelData(ch);
            for (let i = 0; i < length; i++) {
              data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
            }
          }
          return impulse;
        };

        const convolver = audioCtx.createConvolver();
        convolver.buffer = makeReverbImpulse(audioCtx, 2.5, 2.2);
        const reverbGain = audioCtx.createGain();
        reverbGain.gain.value = 0.45;
        convolver.connect(reverbGain).connect(master);

        // 1. Rising sub-drone under the letter assembly
        const drone = audioCtx.createOscillator();
        drone.type = "sine";
        drone.frequency.setValueAtTime(45, now);
        drone.frequency.exponentialRampToValueAtTime(72, now + 1.1);

        const droneGain = audioCtx.createGain();
        droneGain.gain.setValueAtTime(0.0001, now);
        droneGain.gain.exponentialRampToValueAtTime(0.35, now + 0.7);
        droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

        const droneFilter = audioCtx.createBiquadFilter();
        droneFilter.type = "lowpass";
        droneFilter.frequency.value = 300;

        drone.connect(droneFilter).connect(droneGain);
        droneGain.connect(master);
        droneGain.connect(convolver);
        drone.start(now);
        drone.stop(now + 1.6);

        // 2. Cinematic TUDUM impact thump synced to the letters landing (1.42s)
        const thumpTime = now + 1.42;
        const thump = audioCtx.createOscillator();
        thump.type = "sine";
        thump.frequency.setValueAtTime(125, thumpTime);
        thump.frequency.exponentialRampToValueAtTime(32, thumpTime + 0.45);

        const thumpGain = audioCtx.createGain();
        thumpGain.gain.setValueAtTime(0.0001, thumpTime);
        thumpGain.gain.exponentialRampToValueAtTime(0.85, thumpTime + 0.02);
        thumpGain.gain.exponentialRampToValueAtTime(0.0001, thumpTime + 0.75);

        thump.connect(thumpGain);
        thumpGain.connect(master);
        thumpGain.connect(convolver);
        thump.start(thumpTime);
        thump.stop(thumpTime + 0.8);

        // Transient click for crisp definition on the thump
        const clickBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.02, audioCtx.sampleRate);
        const clickData = clickBuffer.getChannelData(0);
        for (let i = 0; i < clickData.length; i++) {
          clickData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / clickData.length, 4);
        }
        const clickSrc = audioCtx.createBufferSource();
        clickSrc.buffer = clickBuffer;
        const clickGain = audioCtx.createGain();
        clickGain.gain.value = 0.25;
        clickSrc.connect(clickGain).connect(master);
        clickSrc.start(thumpTime);

        // 3. Shimmer bells riding the glare sweep (1.55s)
        const bellTime = now + 1.55;
        const bellFreqs = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        bellFreqs.forEach((freq, i) => {
          const osc = audioCtx!.createOscillator();
          osc.type = "sine";
          osc.frequency.value = freq;

          const gain = audioCtx!.createGain();
          gain.gain.setValueAtTime(0.0001, bellTime);
          gain.gain.exponentialRampToValueAtTime(0.12 / (i + 1), bellTime + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, bellTime + 2.5);

          osc.connect(gain);
          gain.connect(master);
          gain.connect(convolver);
          osc.start(bellTime);
          osc.stop(bellTime + 2.6);
        });
      } catch (e) {
        console.warn("AudioContext block by browser auto-play policies:", e);
      }
    };

    // Attempt to trigger sting on mount
    playSting();

    // Unlock audio context on user interaction if blocked
    const unlockAudio = () => {
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
    window.addEventListener("click", unlockAudio);
    window.addEventListener("touchstart", unlockAudio);

    return () => {
      clearTimeout(timer);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-[10000] bg-black flex items-center justify-center overflow-hidden">
      {/* Background radial blue glow */}
      <div className="absolute w-[120vmin] h-[120vmin] rounded-full bg-gradient-radial from-[#1e6fd9]/25 via-[#0b3d91]/8 to-transparent opacity-0 scale-50 animate-bloom filter blur-sm pointer-events-none" />

      {/* Screen flash pulse on impact */}
      <div className="absolute inset-0 bg-gradient-radial from-[#b4d7ff]/20 to-transparent opacity-0 animate-flash pointer-events-none" />

      {/* Light sweep reflection glare */}
      <div className="absolute top-0 -left-[65%] w-[35%] h-full bg-gradient-linear from-transparent via-[#f2f8ff]/40 to-transparent mix-blend-screen opacity-0 animate-sweep pointer-events-none" />

      {/* Intro branding letters */}
      <div className="flex flex-col items-center gap-6 z-10 scale-[0.9] sm:scale-100">
        <div className="flex justify-center select-none" style={{ perspective: 1200 }}>
          {["N", "E", "E", "L", "A", "M"].map((char, index) => (
            <span
              key={index}
              className="inline-block font-['Anton'] font-normal text-6xl sm:text-8xl tracking-wider select-none transform-style-3d opacity-0 animate-letter-emerge"
              style={{
                animationDelay: `${0.1 + index * 0.14}s`,
                backgroundImage: "linear-gradient(180deg, #7ec3ff 0%, #1e6fd9 42%, #0b3d91 78%, #030b1c 100%)",
                backgroundSize: "100% 220%",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 15px rgba(30,111,217,0.75)) drop-shadow(0 0 35px rgba(11,61,145,0.45))",
              }}
            >
              {char}
            </span>
          ))}
        </div>

        {/* Taglines */}
        <div className="flex flex-col items-center gap-1.5 text-center mt-2">
          <span className="text-[#7ec3ff]/70 text-[9px] sm:text-[10px] font-semibold tracking-[0.4em] uppercase opacity-0 animate-fade-in-tagline">
            Presents
          </span>
          <h2 className="font-['Rajdhani'] font-bold text-3xl sm:text-4xl text-amber-500 tracking-[0.3em] uppercase opacity-0 animate-fade-in-title mt-1.5"
            style={{ textShadow: "0 0 25px rgba(245,158,11,0.45)" }}>
            Chitram
          </h2>
        </div>
      </div>

      {/* Screen noise texture overlay */}
      <div className="absolute inset-0 bg-noise opacity-[0.04] mix-blend-overlay pointer-events-none" />

      {/* Global CSS styles for the cinematic intro */}
      <style>{`
        /* Radial gradient helper */
        .bg-gradient-radial {
          background-image: radial-gradient(circle at center, var(--tw-gradient-stops));
        }
        .from-\\[\\#1e6fd9\\]\\/25 { --tw-gradient-from: rgba(30,111,217,0.25) var(--tw-gradient-from-position); }
        .via-\\[\\#0b3d91\\]\\/8 { --tw-gradient-to: rgba(11,61,145,0.08) var(--tw-gradient-to-position); }
        
        /* Noise pattern */
        .bg-noise {
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
        }

        /* Keyframes */
        @keyframes bloomIn {
          0% { opacity: 0; transform: scale(0.5); }
          45% { opacity: 1; transform: scale(1); }
          100% { opacity: 0.65; transform: scale(1.08); }
        }
        .animate-bloom {
          animation: bloomIn 2.8s cubic-bezier(.16,.8,.24,1) forwards;
        }

        @keyframes letterEmerge {
          0% {
            opacity: 0;
            transform: translateZ(-260px) rotateX(55deg) scaleY(1.8);
            filter: drop-shadow(0 0 4px rgba(30,111,217,0.2)) blur(6px);
          }
          45% {
            opacity: 1;
            transform: translateZ(20px) rotateX(-6deg) scaleY(0.94);
            filter: drop-shadow(0 0 25px rgba(30,111,217,1)) drop-shadow(0 0 55px rgba(11,61,145,0.7)) blur(0px);
          }
          70% {
            transform: translateZ(0px) rotateX(2deg) scaleY(1.02);
          }
          100% {
            opacity: 1;
            transform: translateZ(0px) rotateX(0deg) scaleY(1);
            filter: drop-shadow(0 0 15px rgba(30,111,217,0.75)) drop-shadow(0 0 35px rgba(11,61,145,0.45));
          }
        }
        
        @keyframes shimmerCycle {
          0%, 100% { background-position: 0% 0%; }
          50% { background-position: 0% 100%; }
        }

        .animate-letter-emerge {
          animation: letterEmerge 1.15s cubic-bezier(.19,1,.22,1) forwards, shimmerCycle 3.5s ease-in-out infinite 1.9s;
        }

        @keyframes flashPulse {
          0% { opacity: 0; }
          15% { opacity: 1; }
          100% { opacity: 0; }
        }
        .animate-flash {
          animation: flashPulse 0.5s ease-out 1.42s forwards;
        }

        @keyframes sweepLine {
          0% { left: -65%; opacity: 0; }
          8% { opacity: 1; }
          90% { opacity: 1; }
          100% { left: 130%; opacity: 0; }
        }
        .animate-sweep {
          animation: sweepLine 1.0s ease-in-out 1.55s forwards;
        }

        @keyframes fadeInTagline {
          to { opacity: 0.65; }
        }
        .animate-fade-in-tagline {
          animation: fadeInTagline 1.2s ease forwards 2.1s;
        }

        @keyframes fadeInTitle {
          0% { opacity: 0; transform: scale(0.92); filter: blur(4px); }
          100% { opacity: 1; transform: scale(1); filter: blur(0); }
        }
        .animate-fade-in-title {
          animation: fadeInTitle 1.4s cubic-bezier(.16,1,.3,1) forwards 2.3s;
        }
      `}</style>
    </div>
  );
}
