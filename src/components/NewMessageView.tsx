import { useEffect, useState } from 'react';
import { AlertCircle, ArrowUp, Mic, Plus, PlusCircle, X } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import {
  type Contact,
  INVISIBLE_SENTINEL_SYMBOL,
  getTicketChannel,
  isDisconnectedNumber,
} from '../shared/messaging.ts';
import { Avatar } from './Avatar.tsx';
import { DisconnectedNumberMask } from './DisconnectedNumberMask.tsx';
import { PlusMenuDrawer } from './PlusMenuDrawer.tsx';

interface NewMessageViewProps {
  contacts: Contact[];
  initialRecipient?: string;
  onCancel: () => void;
  onSendNewMessage: (recipientNumber: string, body: string) => Promise<void>;
}

export function NewMessageView({
  contacts,
  initialRecipient = '',
  onCancel,
  onSendNewMessage,
}: NewMessageViewProps) {
  const [recipientInput, setRecipientInput] = useState(initialRecipient);
  const [body, setBody] = useState('');
  const [showPickerList, setShowPickerList] = useState(Boolean(!initialRecipient));
  const [unsentFeedback, setUnsentFeedback] = useState<string | null>(null);
  const [recipientNotice, setRecipientNotice] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  const ticketChannel = getTicketChannel(recipientInput);
  const disconnected = !ticketChannel && isDisconnectedNumber(recipientInput);
  const filteredContacts = contacts.filter((c) => {
    const q = recipientInput.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phoneNumber.toLowerCase().includes(q)
    );
  });

  const formatRecordDuration = (total: number) => {
    const mins = Math.floor(total / 60);
    const secs = (total % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const sendText = async (textToSend: string) => {
    const target = recipientInput.trim();
    const text = textToSend.trim();
    if (!text || sending) return;

    if (!target) {
      setRecipientNotice('Alege mai întâi un destinatar sau introdu un număr de telefon.');
      setShowPickerList(true);
      return;
    }

    setRecipientNotice(null);

    if (!getTicketChannel(target) && isDisconnectedNumber(target)) {
      setBody('');
      setUnsentFeedback(
        'Mesajul nu a fost trimis nicăieri. Acest destinatar nu este conectat la mesagerie.'
      );
      await onSendNewMessage(target, text);
      return;
    }

    setSending(true);
    try {
      await onSendNewMessage(target, text);
      setBody('');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendText(body);
  };

  const handleSendVoiceNote = async () => {
    const duration = Math.max(1, recordSeconds);
    setIsRecording(false);
    setRecordSeconds(0);
    await sendText(`🎙️ Mesaj vocal (${formatRecordDuration(duration)})`);
  };

  const handleAttachmentSelect = async (_label: string, sampleText: string) => {
    if (!recipientInput.trim()) {
      setBody(sampleText);
      setRecipientNotice('Alege un destinatar pentru a trimite atașamentul.');
      setShowPickerList(true);
      return;
    }
    await sendText(sampleText);
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#000000]">
      {/* Header matching Screenshot 2 */}
      <header className="relative flex items-center justify-center px-4 h-14 bg-zinc-100 dark:bg-[#1C1C1E] border-b border-zinc-200/70 dark:border-zinc-800/80 shrink-0">
        <h2 className="text-[16px] font-semibold text-zinc-950 dark:text-white">
          Mesaj nou
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="absolute right-4 min-h-[44px] px-1 text-[16px] font-normal text-[#0A84FF] hover:opacity-80"
        >
          Renunță
        </button>
      </header>

      {/* Către: bar with + circular picker icon */}
      <div className="px-4 py-2.5 bg-zinc-50 dark:bg-[#1C1C1E] border-b border-zinc-200/70 dark:border-zinc-800/80 flex items-center gap-2.5 shrink-0">
        <span className="text-[15px] text-zinc-500 dark:text-[#8E8E93] shrink-0">
          Către:
        </span>

        {disconnected ? (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-200 dark:bg-[#2C2C2E] text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <span
                aria-hidden="true"
                className="opacity-0 select-none w-0 overflow-hidden"
              >
                {INVISIBLE_SENTINEL_SYMBOL}
              </span>
              <span>Canal neconectat</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setRecipientInput('');
                setUnsentFeedback(null);
                setRecipientNotice(null);
                setShowPickerList(true);
              }}
              className="text-xs text-[#0A84FF] hover:underline whitespace-nowrap shrink-0"
            >
              Schimbă
            </button>
          </div>
        ) : (
          <input
            type="text"
            value={recipientInput}
            onChange={(e) => {
              setRecipientInput(e.target.value);
              setUnsentFeedback(null);
              setRecipientNotice(null);
              setShowPickerList(true);
            }}
            placeholder="Nume sau număr de telefon"
            autoFocus
            className="flex-1 bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-[#636366] focus:outline-none min-h-[34px] caret-[#0A84FF]"
          />
        )}

        <button
          type="button"
          onClick={() => setShowPickerList((s) => !s)}
          aria-label="Alege din contacte"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#0A84FF] hover:opacity-80 shrink-0"
        >
          <PlusCircle className="w-6 h-6 stroke-[1.75]" />
        </button>
      </div>

      {/* Body area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 apple-scroll">
        {disconnected && (
          <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-[#1C1C1E] space-y-1.5 mb-3">
            <DisconnectedNumberMask className="text-xs font-semibold" />
            <p className="text-xs text-zinc-500 dark:text-[#8E8E93] leading-relaxed">
              Destinatarul nu este conectat la mesagerie și folosește simbolul invizibil în locul numărului real. Mesajele nu se trimit nicăieri.
            </p>
          </div>
        )}

        {recipientNotice && (
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#0A84FF]/12 text-[#0A84FF] text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{recipientNotice}</span>
          </div>
        )}

        {unsentFeedback && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#FF453A]/12 text-[#FF453A] text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{unsentFeedback}</span>
          </div>
        )}

        {showPickerList && !disconnected && (
          <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
            {filteredContacts.map((contact) => (
              <button
                key={contact.id}
                type="button"
                onClick={() => {
                  setRecipientInput(contact.phoneNumber);
                  setUnsentFeedback(null);
                  setRecipientNotice(null);
                  setShowPickerList(false);
                }}
                className="w-full flex items-center gap-3 py-2.5 px-2 hover:bg-zinc-100 dark:hover:bg-[#1C1C1E] rounded-xl transition-colors text-left min-h-[54px]"
              >
                <Avatar
                  name={contact.name}
                  initials={contact.initials}
                  avatarUrl={contact.avatarUrl}
                  accentColor={contact.accentColor}
                  silhouette={
                    !contact.avatarUrl &&
                    !contact.isDisconnected &&
                    (contact.initials === 'OR' ||
                      contact.phoneNumber === '7000' ||
                      contact.phoneNumber === '7001')
                  }
                  isDisconnected={contact.isDisconnected}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-zinc-950 dark:text-white truncate">
                    {contact.isDisconnected ? 'Canal neconectat' : contact.name}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-[#8E8E93] truncate">
                    {contact.isDisconnected ? (
                      <DisconnectedNumberMask />
                    ) : (
                      <span className="font-mono-num">{contact.phoneNumber}</span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Composer Bar matching Screenshot 2 */}
      <form
        onSubmit={handleSubmit}
        className="px-3 sm:px-4 py-2.5 bg-white dark:bg-[#000000] shrink-0"
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPlusMenu(true)}
            aria-label="Aplicații și atașamente"
            className="w-9 h-9 rounded-full bg-zinc-200 dark:bg-[#2C2C2E] text-zinc-600 dark:text-[#8E8E93] hover:text-zinc-900 dark:hover:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>

          <div className="flex-1 flex items-center gap-2 rounded-full border border-zinc-300 dark:border-[#3A3A3C] bg-zinc-50 dark:bg-[#000000] pl-4 pr-1.5 py-1 focus-within:border-[#30D158] transition-colors">
            {isRecording ? (
              <div className="flex-1 flex items-center justify-between gap-2 min-h-[32px]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF453A] animate-pulse" />
                  <span className="text-[14px] font-medium text-zinc-950 dark:text-white tabular-nums">
                    Se înregistrează · {formatRecordDuration(recordSeconds)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecording(false);
                      setRecordSeconds(0);
                    }}
                    aria-label="Anulează înregistrarea"
                    className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-[#2C2C2E] text-zinc-600 dark:text-zinc-300 flex items-center justify-center hover:opacity-85 transition-opacity"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSendVoiceNote}
                    aria-label="Trimite mesaj vocal"
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-all active:scale-95 ${
                      disconnected ? 'bg-zinc-600' : 'bg-[#30D158]'
                    }`}
                  >
                    <ArrowUp className="w-4 h-4 stroke-[2.75]" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={
                    disconnected
                      ? 'Neconectat — mesajul nu se trimite'
                      : 'Mesaj text · SMS'
                  }
                  className="flex-1 bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-[#636366] focus:outline-none min-h-[32px]"
                />

                {body.trim() && recipientInput.trim() ? (
                  <button
                    type="submit"
                    disabled={sending}
                    aria-label="Trimite"
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-all active:scale-95 ${
                      disconnected ? 'bg-zinc-600' : 'bg-[#30D158]'
                    }`}
                  >
                    <ArrowUp className="w-4 h-4 stroke-[2.75]" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRecordSeconds(0);
                      setIsRecording(true);
                    }}
                    aria-label="Înregistrează mesaj vocal"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-500 dark:text-[#8E8E93] hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-[#1C1C1E] transition-colors"
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        {ticketChannel && (
          <span aria-hidden="true" className="opacity-0 select-none h-0 block overflow-hidden">
            {INVISIBLE_SENTINEL_SYMBOL}
          </span>
        )}
      </form>

      <AnimatePresence>
        {showPlusMenu && (
          <PlusMenuDrawer
            disabled={disconnected}
            onSelectAttachment={handleAttachmentSelect}
            onClose={() => setShowPlusMenu(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

