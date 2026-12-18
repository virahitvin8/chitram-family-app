import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { hasParentPin, verifyParentPin } from '../../lib/pin';

interface ParentGateProps {
  open: boolean;
  title?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function ParentGate({
  open,
  title = 'Parent Verification',
  onSuccess,
  onCancel,
}: ParentGateProps) {
  const [pin, setPin] = useState('');
  const [mathAnswer, setMathAnswer] = useState('');
  const [error, setError] = useState('');
  const pinConfigured = hasParentPin();

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pinConfigured) {
      const ok = await verifyParentPin(pin);
      if (ok) {
        setPin('');
        onSuccess();
      } else {
        setError('Incorrect Parent PIN. Try again.');
      }
    } else {
      if (mathAnswer.trim() === '56') {
        setMathAnswer('');
        onSuccess();
      } else {
        setError('Please answer 7 × 8 correctly.');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#16161D] border border-[#272733] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E50914]/15 flex items-center justify-center">
              <Lock className="w-6 h-6 text-[#E50914]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#F4F4F6]">{title}</h2>
              <p className="text-xs text-[#A1A1AA]">
                {pinConfigured ? 'Enter your Parent PIN' : 'Solve to continue (7 × 8 = ?)'}
              </p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="w-12 h-12 rounded-xl bg-[#20202A] flex items-center justify-center text-[#A1A1AA] hover:text-white"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {pinConfigured ? (
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter Parent PIN"
              className="w-full min-h-[52px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-center text-xl tracking-widest focus:outline-none focus:border-[#E50914]"
              autoFocus
            />
          ) : (
            <input
              type="number"
              inputMode="numeric"
              value={mathAnswer}
              onChange={(e) => setMathAnswer(e.target.value)}
              placeholder="7 × 8 = ?"
              className="w-full min-h-[52px] px-4 rounded-xl bg-[#0B0B0F] border border-[#272733] text-[#F4F4F6] text-center text-xl focus:outline-none focus:border-[#E50914]"
              autoFocus
            />
          )}

          {error && <p className="text-sm text-[#E50914] text-center">{error}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 min-h-[52px] rounded-xl bg-[#20202A] text-[#F4F4F6] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[52px] rounded-xl bg-[#E50914] text-white font-bold"
            >
              Unlock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
