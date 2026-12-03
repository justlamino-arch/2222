import { useEffect, useState } from 'react';
import { Mic, MicOff, PhoneOff, Volume2 } from 'lucide-react';
import { type Contact, INVISIBLE_SENTINEL_SYMBOL } from '../shared/messaging.ts';
import { Avatar } from './Avatar.tsx';

interface CallOverlayProps {
  targetName: string;
  targetNumber: string;
  contact?: Contact;
  isDisconnected: boolean;
  onEndCall: (durationSeconds: number) => void;
}

export function CallOverlay({
  targetName,
  targetNumber,
  contact,
  isDisconnected,
  onEndCall,
}: CallOverlayProps) {
  const [seconds, setSeconds] = useState(0);
  const [phase, setPhase] = useState<'ringing' | 'connected' | 'failed'>(
    isDisconnected ? 'failed' : 'ringing'
  );
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);

  useEffect(() => {
    if (isDisconnected) {
      setPhase('failed');
      return;
    }

    const connectTimer = setTimeout(() => {
      setPhase('connected');
    }, 1800);

    return () => clearTimeout(connectTimer);
  }, [isDisconnected]);

  useEffect(() => {
    if (phase !== 'connected') return;
    const interval = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const formatTimer = (total: number) => {
    const mins = Math.floor(total / 60)
      .toString()
      .padStart(2, '0');
    const secs = (total % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/92 backdrop-blur-2xl text-white flex flex-col items-center justify-between py-14 px-6">
      <div className="flex flex-col items-center text-center mt-6">
        <Avatar
          name={targetName}
          initials={contact?.initials || '?'}
          avatarUrl={contact?.avatarUrl}
          accentColor={contact?.accentColor}
          isDisconnected={isDisconnected}
          size="xl"
        />
        <h2 className="mt-5 text-2xl sm:text-3xl font-semibold tracking-tight">
          {isDisconnected ? 'Linie neconectată' : targetName}
        </h2>
        <p className="mt-1.5 text-sm text-zinc-400 font-mono-num">
          {isDisconnected ? (
            <span className="inline-flex items-center">
              <span aria-hidden="true" className="opacity-0 select-none w-0 overflow-hidden">
                {INVISIBLE_SENTINEL_SYMBOL}
              </span>
              <span className="font-sans">Serviciu indisponibil</span>
            </span>
          ) : (
            targetNumber
          )}
        </p>
        <p
          className={`mt-4 text-base tabular-nums font-medium ${
            phase === 'failed'
              ? 'text-[#FF453A]'
              : phase === 'connected'
              ? 'text-zinc-200'
              : 'text-zinc-400'
          }`}
        >
          {phase === 'failed'
            ? 'Apel eșuat — număr fără conexiune'
            : phase === 'ringing'
            ? 'Se apelează…'
            : formatTimer(seconds)}
        </p>
      </div>

      <div className="w-full max-w-xs flex flex-col items-center gap-10 mb-4">
        <div className="grid grid-cols-2 gap-8">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            disabled={phase === 'failed'}
            aria-label={muted ? 'Activează microfonul' : 'Dezactivează microfonul'}
            className={`w-16 h-16 rounded-full flex flex-col items-center justify-center transition-colors disabled:opacity-30 ${
              muted ? 'bg-white text-zinc-950' : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
          >
            {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>
          <button
            type="button"
            onClick={() => setSpeaker((s) => !s)}
            disabled={phase === 'failed'}
            aria-label={speaker ? 'Dezactivează difuzorul' : 'Activează difuzorul'}
            className={`w-16 h-16 rounded-full flex flex-col items-center justify-center transition-colors disabled:opacity-30 ${
              speaker ? 'bg-white text-zinc-950' : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
          >
            <Volume2 className="w-6 h-6" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onEndCall(seconds)}
          aria-label="Închide apelul"
          className="w-[72px] h-[72px] rounded-full bg-[#FF3B30] hover:bg-[#E0352B] active:scale-95 text-white flex items-center justify-center shadow-lg transition-all"
        >
          <PhoneOff className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
}
