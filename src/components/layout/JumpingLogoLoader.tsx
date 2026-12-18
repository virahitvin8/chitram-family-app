interface JumpingLogoLoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export default function JumpingLogoLoader({
  label = 'Loading FamilyPlayer...',
  fullScreen = false,
}: JumpingLogoLoaderProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 p-8 text-center ${
        fullScreen ? 'min-h-[60vh]' : 'min-h-[220px]'
      }`}
    >
      <div className="relative flex flex-col items-center">
        <img
          src="./icons/icon-192.png"
          alt="FamilyPlayer Loading"
          className="w-20 h-20 rounded-3xl object-cover shadow-lg fp-jump-logo border-2 border-[#fbbf24]"
        />
        <div className="w-14 h-2.5 rounded-full bg-black/45 mt-2 fp-jump-shadow" />
      </div>
      <p className="text-sm font-bold text-[#b7e4c7] tracking-wide">{label}</p>
    </div>
  );
}
