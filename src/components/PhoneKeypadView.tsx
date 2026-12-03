import { useState } from 'react';
import { Delete, MessageSquare, Phone } from 'lucide-react';
import {
  type Contact,
  getTicketChannel,
  isDisconnectedNumber,
} from '../shared/messaging.ts';
import { playKeypadTone } from '../utils/sound.ts';
import { DisconnectedNumberMask } from './DisconnectedNumberMask.tsx';

interface PhoneKeypadViewProps {
  contacts: Contact[];
  onStartCall: (number: string) => void;
  onStartMessage: (number: string) => void;
}

const KEYPAD_KEYS = [
  { digit: '1', letters: '' },
  { digit: '2', letters: 'ABC' },
  { digit: '3', letters: 'DEF' },
  { digit: '4', letters: 'GHI' },
  { digit: '5', letters: 'JKL' },
  { digit: '6', letters: 'MNO' },
  { digit: '7', letters: 'PQRS' },
  { digit: '8', letters: 'TUV' },
  { digit: '9', letters: 'WXYZ' },
  { digit: '*', letters: '' },
  { digit: '0', letters: '+' },
  { digit: '#', letters: '' },
];

export function PhoneKeypadView({
  contacts,
  onStartCall,
  onStartMessage,
}: PhoneKeypadViewProps) {
  const [dialed, setDialed] = useState('');

  const matchedContact = contacts.find(
    (c) => c.phoneNumber.replace(/[\s\-().]/g, '') === dialed.replace(/[\s\-().]/g, '')
  );
  const ticketChannel = getTicketChannel(dialed);
  const disconnected = !ticketChannel && isDisconnectedNumber(dialed);

  const handleDigit = (digit: string) => {
    playKeypadTone(digit);
    setDialed((prev) => (prev.length < 18 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setDialed((prev) => prev.slice(0, -1));
  };

  return (
    <div className="flex flex-col items-center justify-between h-full px-6 py-6 max-w-md mx-auto w-full select-none">
      {/* Display readout */}
      <div className="w-full min-h-[96px] flex flex-col items-center justify-center text-center">
        <div
          className={`text-3xl sm:text-4xl font-semibold tracking-tight font-mono-num min-h-[44px] flex items-center justify-center break-all ${
            disconnected ? 'text-zinc-400 dark:text-zinc-500' : 'text-zinc-950 dark:text-white'
          }`}
        >
          {dialed ? (
            disconnected ? (
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="opacity-0 select-none w-0 overflow-hidden">
                  &amp;
                </span>
                <span className="text-xl sm:text-2xl font-sans font-medium text-zinc-500 dark:text-zinc-400">
                  Canal izolat
                </span>
              </span>
            ) : (
              dialed
            )
          ) : (
            <span className="text-zinc-300 dark:text-zinc-700 text-xl font-sans font-normal">
              Introdu un număr
            </span>
          )}
        </div>

        <div className="mt-1.5 min-h-[22px] text-xs">
          {disconnected ? (
            <DisconnectedNumberMask />
          ) : ticketChannel ? (
            <span className="text-zinc-500 dark:text-zinc-400">
              Canal bilete · Local
              <span aria-hidden="true" className="opacity-0 select-none w-0 overflow-hidden inline-block">
                &amp;
              </span>
            </span>
          ) : matchedContact ? (
            <span className="text-[#007AFF] font-medium">{matchedContact.name}</span>
          ) : dialed ? (
            <span className="text-zinc-500 dark:text-zinc-400">Număr nou · Mesagerie activă</span>
          ) : null}
        </div>
      </div>

      {/* Circular iOS Keypad Grid */}
      <div className="grid grid-cols-3 gap-x-6 gap-y-4 my-4">
        {KEYPAD_KEYS.map((key) => (
          <button
            key={key.digit}
            type="button"
            onClick={() => handleDigit(key.digit)}
            className="w-[74px] h-[74px] sm:w-[78px] sm:h-[78px] rounded-full bg-zinc-100 hover:bg-zinc-200/80 active:bg-zinc-300 dark:bg-zinc-800/90 dark:hover:bg-zinc-700/80 dark:active:bg-zinc-600 flex flex-col items-center justify-center transition-all duration-100 active:scale-95 focus-visible:outline-2 focus-visible:outline-[#007AFF]"
          >
            <span className="text-[28px] leading-none font-normal text-zinc-950 dark:text-white tabular-nums">
              {key.digit}
            </span>
            {key.letters && (
              <span className="text-[9px] font-semibold tracking-[0.14em] text-zinc-500 dark:text-zinc-400 mt-1">
                {key.letters}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Bottom Action Row: Message, Call, Backspace */}
      <div className="grid grid-cols-3 gap-x-6 items-center justify-items-center w-full max-w-[270px] pb-2">
        <button
          type="button"
          disabled={!dialed}
          onClick={() => dialed && onStartMessage(dialed)}
          aria-label="Trimite mesaj la acest număr"
          className="w-14 h-14 rounded-full bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[#007AFF] disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#007AFF]"
        >
          <MessageSquare className="w-5 h-5" />
        </button>

        <button
          type="button"
          disabled={!dialed}
          onClick={() => dialed && onStartCall(dialed)}
          aria-label="Apelează"
          className="w-[74px] h-[74px] rounded-full bg-[#34C759] hover:bg-[#2EB350] active:bg-[#279E45] text-white disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center shadow-sm transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#34C759]"
        >
          <Phone className="w-7 h-7 fill-current" />
        </button>

        <button
          type="button"
          disabled={!dialed}
          onClick={handleBackspace}
          aria-label="Șterge ultima cifră"
          className="w-14 h-14 rounded-full text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white disabled:opacity-20 disabled:pointer-events-none flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-[#007AFF]"
        >
          <Delete className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}
