import { useEffect, useRef, useState } from 'react';
import { Camera, Eye, ImagePlus, RotateCcw, Shuffle, Sparkles, Users } from 'lucide-react';
import {
  commitGameMove,
  createAuthoritativeGameRoom,
  joinAuthoritativeGameRoom,
  subscribeGameRoomUpdates,
  type GameRoomRecord,
} from '../../../services/gameRoomService';
import { supabase } from '../../../lib/supabase';
import { useAppStore } from '../../../store/useAppStore';

// Original / public-domain safe built-in vector art rendered to Canvas DataURL
function makeCuratedPainting(theme: 'island' | 'temple' | 'lotus'): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createLinearGradient(0, 0, 0, 480);
  if (theme === 'island') {
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.55, '#86efac');
    grad.addColorStop(1, '#14532d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 480, 480);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(360, 100, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(240, 420, 210, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(190, 240, 100, 90);
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(175, 245);
    ctx.lineTo(240, 185);
    ctx.lineTo(305, 245);
    ctx.closePath();
    ctx.fill();
  } else if (theme === 'lotus') {
    grad.addColorStop(0, '#0f766e');
    grad.addColorStop(1, '#052e16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 480, 480);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(240, 340, 175, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    const petals = ['#fb7185', '#f472b6', '#fda4af', '#fb7185', '#fef08a'];
    petals.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(160 + i * 40, 240 - Math.abs(2 - i) * 20, 46, 96, (i - 2) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.5, '#166534');
    grad.addColorStop(1, '#052e16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 480, 480);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(160, 290, 160, 110);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(140, 290);
    ctx.lineTo(240, 120);
    ctx.lineTo(340, 290);
    ctx.closePath();
    ctx.fill();
  }
  return canvas.toDataURL('image/png');
}

export function createScrambledTiles(gridSize: number): number[] {
  const total = gridSize * gridSize;
  const arr = Array.from({ length: total }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.every((v, idx) => v === idx)) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export default function PhotoJigsawGame() {
  const { userName, userId } = useAppStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [gridSize, setGridSize] = useState<3 | 4>(3);
  const [imageSrc, setImageSrc] = useState(() => makeCuratedPainting('island'));
  const [tiles, setTiles] = useState<number[]>(() => createScrambledTiles(3));
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [room, setRoom] = useState<GameRoomRecord | null>(null);
  const [joinCode, setJoinCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const solved = tiles.every((v, i) => v === i);

  useEffect(() => {
    if (solved) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [solved]);

  useEffect(() => {
    if (!room || room.id.startsWith('local_game_')) return;
    const ch = subscribeGameRoomUpdates(room.id, (updated) => {
      setRoom(updated);
      if (Array.isArray(updated.state_json?.tiles)) {
        setTiles(updated.state_json.tiles);
        if (updated.state_json.gridSize) setGridSize(updated.state_json.gridSize);
        if (updated.state_json.imageSrc) setImageSrc(updated.state_json.imageSrc);
      }
    });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [room?.id]);

  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const resetPuzzle = (nextSize = gridSize, nextImg = imageSrc) => {
    const scrambled = createScrambledTiles(nextSize);
    setGridSize(nextSize);
    setImageSrc(nextImg);
    setTiles(scrambled);
    setSelectedSlot(null);
    setMoves(0);
    setElapsedSec(0);
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 480;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        canvas.getContext('2d')?.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resetPuzzle(gridSize, canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleStartCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (camRef.current) {
          camRef.current.srcObject = stream;
          camRef.current.play().catch(() => {});
        }
      });
    } catch {
      setStatusMsg('Camera unavailable or denied.');
    }
  };

  const handleSnapSelfie = () => {
    const v = camRef.current;
    if (!v) return;
    const size = 480;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const minSide = Math.min(v.videoWidth || size, v.videoHeight || size);
    const sx = ((v.videoWidth || size) - minSide) / 2;
    const sy = ((v.videoHeight || size) - minSide) / 2;
    canvas.getContext('2d')?.drawImage(v, sx, sy, minSide, minSide, 0, 0, size, size);
    resetPuzzle(gridSize, canvas.toDataURL('image/jpeg', 0.85));
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const handleHostMulti = async () => {
    try {
      const created = await createAuthoritativeGameRoom({
        gameType: 'jigsaw',
        initialState: { tiles, gridSize, imageSrc },
        playerName: userName || 'Player 1',
      });
      setRoom(created);
      setStatusMsg(`Puzzle room ready: ${created.join_code} (Take turns swapping tiles!)`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to host puzzle room.');
    }
  };

  const handleJoinMulti = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const joined = await joinAuthoritativeGameRoom({
        joinCode,
        gameType: 'jigsaw',
        playerName: userName || 'Player 2',
      });
      setRoom(joined);
      if (Array.isArray(joined.state_json?.tiles)) setTiles(joined.state_json.tiles);
      if (joined.state_json?.gridSize) setGridSize(joined.state_json.gridSize);
      if (joined.state_json?.imageSrc) setImageSrc(joined.state_json.imageSrc);
      setStatusMsg(`Joined Photo Puzzle room ${joined.join_code}!`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Could not join puzzle room.');
    }
  };

  const handleTileClick = async (slotIndex: number) => {
    if (solved) return;
    if (room && room.turn_user_id && room.turn_user_id !== userId) {
      setStatusMsg('Wait for the other family player to swap their tile.');
      return;
    }
    if (selectedSlot === null) {
      setSelectedSlot(slotIndex);
      return;
    }
    if (selectedSlot === slotIndex) {
      setSelectedSlot(null);
      return;
    }
    const next = [...tiles];
    [next[selectedSlot], next[slotIndex]] = [next[slotIndex], next[selectedSlot]];
    setTiles(next);
    setSelectedSlot(null);
    setMoves((m) => m + 1);

    if (room) {
      const opp = room.players_json.find((p) => p.userId !== userId);
      const isSolved = next.every((v, idx) => v === idx);
      try {
        const updated = await commitGameMove({
          room,
          nextState: { tiles: next, gridSize, imageSrc },
          nextTurnUserId: opp?.userId || room.turn_user_id,
          winnerId: isSolved ? userId || 'winner' : null,
        });
        setRoom(updated);
      } catch (err) {
        setStatusMsg(err instanceof Error ? err.message : 'Sync conflict.');
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Art / Upload / Selfie Controls */}
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUploadPhoto} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs flex items-center gap-1.5"
          >
            <ImagePlus className="w-4 h-4" /> Upload Photo
          </button>
          <button
            onClick={handleStartCamera}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#3B82F6] text-white font-extrabold text-xs flex items-center gap-1.5"
          >
            <Camera className="w-4 h-4" /> Take Selfie
          </button>
          <button
            onClick={() => resetPuzzle(gridSize, makeCuratedPainting('island'))}
            className="min-h-[44px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-[#cbead5]"
          >
            Island Art
          </button>
          <button
            onClick={() => resetPuzzle(gridSize, makeCuratedPainting('lotus'))}
            className="min-h-[44px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-[#cbead5]"
          >
            Lotus Art
          </button>
          <button
            onClick={() => resetPuzzle(gridSize, makeCuratedPainting('temple'))}
            className="min-h-[44px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs font-bold text-[#cbead5]"
          >
            Temple Art
          </button>
        </div>

        <div className="flex gap-1.5">
          {([3, 4] as const).map((sz) => (
            <button
              key={sz}
              onClick={() => resetPuzzle(sz, imageSrc)}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold border ${
                gridSize === sz ? 'bg-[#F59E0B] text-[#052e16] border-[#fbbf24]' : 'bg-[#0c291b] text-[#cbead5] border-[#3f7e52]'
              }`}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>
      </div>

      {cameraOpen && (
        <div className="rounded-2xl bg-black/85 p-3 space-y-2 max-w-sm mx-auto">
          <video ref={camRef} playsInline muted className="w-full rounded-xl" />
          <button
            onClick={handleSnapSelfie}
            className="w-full min-h-[44px] rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-sm"
          >
            Snap &amp; Turn into Puzzle
          </button>
        </div>
      )}

      {/* Multiplayer Turn Sync Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex gap-2">
          <button
            onClick={handleHostMulti}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#164730] border border-[#4ade80]/40 text-white font-bold flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-[#4ade80]" /> Turn Multiplayer
          </button>
          <button
            onClick={() => setShowHint(!showHint)}
            className="min-h-[40px] px-3 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-[#fbbf24] font-bold flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" /> {showHint ? 'Hide Guide' : 'Peek Guide'}
          </button>
        </div>

        <form onSubmit={handleJoinMulti} className="flex gap-1.5">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Puzzle Code"
            className="w-28 min-h-[40px] px-2.5 rounded-xl bg-[#0c291b] border border-[#3f7e52] text-xs text-white uppercase"
          />
          <button type="submit" className="min-h-[40px] px-3 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs">
            Join
          </button>
        </form>
      </div>

      {statusMsg && <p className="text-xs font-bold text-[#86efac]">{statusMsg}</p>}

      <div className="flex items-center justify-between text-xs font-extrabold text-[#cbead5]">
        <span>Moves: {moves} • Time: {elapsedSec}s</span>
        <button
          onClick={() => resetPuzzle(gridSize, imageSrc)}
          className="px-3 py-1.5 rounded-lg bg-[#0c291b] border border-[#3f7e52] flex items-center gap-1"
        >
          <Shuffle className="w-3.5 h-3.5" /> Reshuffle
        </button>
      </div>

      {/* Puzzle Grid */}
      <div className="relative max-w-[380px] mx-auto aspect-square rounded-2xl overflow-hidden border-4 border-[#15803d] bg-[#0c291b] shadow-2xl">
        <div
          className="w-full h-full grid gap-0.5 bg-[#052e16]"
          style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
        >
          {tiles.map((pieceIdx, slotIdx) => {
            const origRow = Math.floor(pieceIdx / gridSize);
            const origCol = pieceIdx % gridSize;
            const bgX = gridSize > 1 ? (origCol * 100) / (gridSize - 1) : 0;
            const bgY = gridSize > 1 ? (origRow * 100) / (gridSize - 1) : 0;
            const selected = selectedSlot === slotIdx;
            const correct = pieceIdx === slotIdx;

            return (
              <button
                key={slotIdx}
                type="button"
                onClick={() => handleTileClick(slotIdx)}
                className={`relative w-full h-full transition-transform ${
                  selected ? 'ring-4 ring-[#fbbf24] z-10 scale-[0.96]' : ''
                }`}
                style={{
                  backgroundImage: `url("${imageSrc}")`,
                  backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
                  backgroundPosition: `${bgX}% ${bgY}%`,
                }}
                aria-label={`Tile ${slotIdx + 1}`}
              >
                {!correct && (
                  <span className="absolute bottom-1 right-1 px-1 rounded bg-black/55 text-[9px] font-bold text-white/80">
                    {pieceIdx + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {showHint && (
          <img
            src={imageSrc}
            alt="Puzzle Reference"
            className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
          />
        )}
      </div>

      {solved && (
        <div className="rounded-2xl bg-[#22C55E]/20 border border-[#4ade80] p-4 text-center space-y-2">
          <p className="text-base font-extrabold text-[#4ade80] flex items-center justify-center gap-1.5">
            <Sparkles className="w-5 h-5" /> Puzzle Completed in {moves} moves ({elapsedSec}s)!
          </p>
          <button
            onClick={() => resetPuzzle(gridSize, imageSrc)}
            className="min-h-[44px] px-4 rounded-xl bg-[#22C55E] text-[#052e16] font-extrabold text-xs inline-flex items-center gap-1"
          >
            <RotateCcw className="w-4 h-4" /> Play Again
          </button>
        </div>
      )}
    </div>
  );
}
