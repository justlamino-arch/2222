import { useEffect, useRef, useState } from 'react';
import { type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Mic,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  type ChatMessage,
  type Contact,
  type ConversationThread,
  INVISIBLE_SENTINEL_SYMBOL,
  getTicketChannel,
} from '../shared/messaging.ts';
import { Avatar } from './Avatar.tsx';
import { DisconnectedNumberMask } from './DisconnectedNumberMask.tsx';
import { PlusMenuDrawer } from './PlusMenuDrawer.tsx';

interface ChatThreadViewProps {
  thread: ConversationThread;
  contact?: Contact;
  messages: ChatMessage[];
  totalUnread: number;
  isTyping: boolean;
  firebaseUser?: User | null;
  authLoading?: boolean;
  authError?: string | null;
  onConnectGoogle?: () => void;
  onBack: () => void;
  onOpenContactSheet: () => void;
  onSendMessage: (recipientNumber: string, body: string) => Promise<void>;
  onCall: (number: string) => void;
}

function isStandaloneEmoji(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 8) return false;
  return /^(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})+$/u.test(trimmed);
}

function renderMessageBody(body: string) {
  const lines = body.split('\n');
  if (lines[0] === 'Bilet electronic nr.' && lines.length >= 2) {
    return (
      <div className="whitespace-pre-line">
        <div>{lines[0]}</div>
        <div className="text-[#007AFF] dark:text-[#0A84FF] underline font-medium tabular-nums">
          {lines[1]}
        </div>
        {lines.slice(2).map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      </div>
    );
  }
  return <span className="whitespace-pre-line">{body}</span>;
}

export function ChatThreadView({
  thread,
  contact,
  messages,
  totalUnread,
  isTyping,
  firebaseUser,
  authLoading,
  authError,
  onConnectGoogle,
  onBack,
  onOpenContactSheet,
  onSendMessage,
  onCall,
}: ChatThreadViewProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isTyping]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    setIsRecording(false);
    setRecordSeconds(0);
  }, [thread.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft('');
    setSending(true);
    try {
      await onSendMessage(thread.phoneNumber, trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleAttachmentSend = async (_label: string, sampleText: string) => {
    if (sending) return;
    setSending(true);
    try {
      await onSendMessage(thread.phoneNumber, sampleText);
    } finally {
      setSending(false);
    }
  };

  const formatDateGroup = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const isSameCalendarDay = (a: Date, b: Date) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();

    const time = d.toLocaleTimeString('ro-RO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    if (isSameCalendarDay(d, now)) {
      return `Azi ${time}`;
    }
    if (isSameCalendarDay(d, yesterday)) {
      return `Ieri ${time}`;
    }

    const weekday = d.toLocaleDateString('ro-RO', { weekday: 'short' });
    const dayMonth = d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
    return `${weekday}, ${dayMonth}, ${time}`;
  };

  const formatRecordDuration = (total: number) => {
    const mins = Math.floor(total / 60);
    const secs = (total % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const handleSendVoiceNote = async () => {
    const duration = Math.max(1, recordSeconds);
    setIsRecording(false);
    setRecordSeconds(0);
    if (sending) return;
    setSending(true);
    try {
      await onSendMessage(
        thread.phoneNumber,
        `🎙️ Mesaj vocal (${formatRecordDuration(duration)})`
      );
    } finally {
      setSending(false);
    }
  };

  const lastSentIndex = [...messages].reverse().findIndex((m) => m.direction === 'sent');
  const lastSentId =
    lastSentIndex >= 0 ? messages[messages.length - 1 - lastSentIndex]?.id : null;

  const isDisconnected = thread.isDisconnected;

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#000000]">
      {/* Authentic iOS Centered-Avatar Header matching Screenshot 3 */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-3 sm:px-5 py-2.5 bg-white/90 dark:bg-[#1C1C1E]/80 backdrop-blur-2xl border-b border-zinc-200/70 dark:border-zinc-800/80 shrink-0">
        <div className="flex items-center min-w-[72px]">
          <button
            type="button"
            onClick={onBack}
            aria-label="Înapoi la mesaje"
            className="lg:hidden min-h-[44px] flex items-center gap-0.5 text-[#0A84FF] hover:opacity-80"
          >
            <ChevronLeft className="w-7 h-7 -ml-1.5" />
            {totalUnread > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#0A84FF] text-white text-xs font-semibold tabular-nums">
                {totalUnread}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenContactSheet}
          className="flex flex-col items-center justify-center group min-w-0 px-2"
        >
          <Avatar
            name={thread.title}
            initials={contact?.initials || thread.title.slice(0, 2).toUpperCase()}
            avatarUrl={contact?.avatarUrl}
            accentColor={contact?.accentColor}
            silhouette={
              !contact?.avatarUrl &&
              !isDisconnected &&
              (contact?.initials === 'OR' ||
                thread.phoneNumber === '7000' ||
                thread.phoneNumber === '7001')
            }
            isDisconnected={isDisconnected}
            size="md"
          />
          <span className="mt-1 inline-flex items-center gap-0.5 text-xs font-medium text-zinc-950 dark:text-white group-hover:text-[#0A84FF] transition-colors truncate max-w-[180px]">
            <span className="truncate">
              {isDisconnected ? 'Canal neconectat' : thread.title}
            </span>
            <ChevronRight className="w-3 h-3 text-zinc-500 shrink-0" />
          </span>
        </button>

        <div className="flex items-center justify-end min-w-[72px]">
          <button
            type="button"
            onClick={() => onCall(thread.phoneNumber)}
            aria-label="Apelează"
            className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#0A84FF] hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <Phone className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Scrollable Message Stream */}
      <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 py-4 space-y-2 apple-scroll">
        {/* Top Channel Label */}
        {!isDisconnected ? (
          <div className="text-center pt-1 pb-2 space-y-2">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-[#8E8E93]">
              Mesaj text · SMS
            </p>
            {Boolean(getTicketChannel(thread.phoneNumber)) &&
              !firebaseUser &&
              onConnectGoogle && (
                <div className="inline-flex flex-col items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-zinc-100 dark:bg-[#1C1C1E] border border-zinc-200/70 dark:border-zinc-800/80">
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={onConnectGoogle}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>
                      {authLoading ? 'Se conectează…' : 'Conectează Google'}
                    </span>
                  </button>
                  {authError && (
                    <span className="text-[11px] text-[#FF453A] max-w-[260px]">
                      {authError}
                    </span>
                  )}
                </div>
              )}
          </div>
        ) : (
          <div className="max-w-md mx-auto my-4 p-4 rounded-2xl bg-zinc-100 dark:bg-[#1C1C1E] text-center space-y-1.5">
            <DisconnectedNumberMask className="justify-center text-xs font-semibold" />
            <p className="text-xs text-zinc-500 dark:text-[#8E8E93] leading-relaxed">
              Acest canal nu este conectat la mesagerie. Orice mesaj trimis aici este oprit local și nu ajunge nicăieri.
            </p>
          </div>
        )}

        {messages.map((msg, idx) => {
          const isSent = msg.direction === 'sent';
          const isNotSentDisconnected = msg.status === 'not_sent_disconnected';
          const nextMsg = messages[idx + 1];
          const isLastInGroup = !nextMsg || nextMsg.direction !== msg.direction;
          const prevMsg = messages[idx - 1];
          const showTimestamp =
            !prevMsg ||
            new Date(msg.timestamp).getTime() - new Date(prevMsg.timestamp).getTime() >
              15 * 60_000;

          const emojiOnly = !isNotSentDisconnected && isStandaloneEmoji(msg.body);

          const bubbleColor = isNotSentDisconnected
            ? 'bg-zinc-200 dark:bg-[#1C1C1E] text-zinc-500 dark:text-zinc-400'
            : isSent
            ? 'bg-[#30D158] text-white'
            : 'bg-[#E9E9EB] dark:bg-[#262629] text-zinc-950 dark:text-white';

          return (
            <div key={msg.id} className="space-y-1">
              {showTimestamp && (
                <div className="text-center py-2">
                  <span className="text-[11px] font-medium text-zinc-500 dark:text-[#8E8E93] tabular-nums">
                    {formatDateGroup(msg.timestamp)}
                  </span>
                </div>
              )}

              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className={`flex flex-col ${isSent ? 'items-end' : 'items-start'}`}
              >
                <div className="relative group max-w-[66%] sm:max-w-[245px] flex items-end gap-2">
                  <div
                    className={
                      emojiOnly
                        ? 'text-left text-5xl leading-none py-1 px-1 select-none'
                        : `text-left px-4 py-2 rounded-[20px] text-[15px] leading-snug break-words ${bubbleColor} ${
                            isLastInGroup && !isNotSentDisconnected
                              ? isSent
                                ? 'bubble-sent'
                                : 'bubble-received'
                              : ''
                          }`
                    }
                  >
                    {renderMessageBody(msg.body)}
                  </div>

                  {isNotSentDisconnected && (
                    <span
                      className="text-[#FF453A] shrink-0 mb-1"
                      title="Mesaj netrimis — canal neconectat"
                    >
                      <AlertCircle className="w-5 h-5" />
                    </span>
                  )}
                </div>

                {isSent && isNotSentDisconnected && (
                  <span className="mt-1 text-[11px] font-medium text-[#FF453A]">
                    Netrimis · Nu s-a transmis nicăieri
                  </span>
                )}

                {isSent && !isNotSentDisconnected && msg.id === lastSentId && (
                  <span className="mt-1 mr-1 text-[11px] font-medium text-zinc-500 dark:text-[#8E8E93]">
                    {msg.status === 'read' ? 'Citit' : 'Livrat'}
                  </span>
                )}
              </motion.div>
            </div>
          );
        })}

        {isTyping && !isDisconnected && (
          <div className="flex items-start pt-1">
            <div className="px-4 py-3 rounded-[20px] bg-[#E9E9EB] dark:bg-[#262629] bubble-received flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce [animation-delay:-0.2s]" />
              <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce [animation-delay:-0.1s]" />
              <span className="w-2 h-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce" />
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Bottom Composer Bar matching Screenshot 3 (+ button on left + rounded pill input) */}
      <form
        onSubmit={handleSubmit}
        className="px-3 sm:px-5 py-2.5 bg-white dark:bg-[#000000] shrink-0"
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPlusMenu(true)}
            aria-label="Aplicații și atașamente"
            className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-full bg-zinc-200 dark:bg-[#1C1C1E] text-zinc-600 dark:text-[#8E8E93] hover:text-zinc-900 dark:hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <Plus className="w-5 h-5" />
          </button>

          <div className="flex-1 flex items-center gap-2 rounded-full border border-zinc-300 dark:border-[#2C2C2E] bg-zinc-50 dark:bg-[#000000] pl-4 pr-1.5 py-1 focus-within:border-[#30D158] transition-colors">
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
                      isDisconnected ? 'bg-zinc-600' : 'bg-[#30D158]'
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
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    isDisconnected
                      ? 'Neconectat — mesajul nu se trimite'
                      : 'Mesaj text · SMS'
                  }
                  className="flex-1 bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-[#636366] focus:outline-none min-h-[32px]"
                />

                {draft.trim() ? (
                  <button
                    type="submit"
                    disabled={sending}
                    aria-label="Trimite mesaj"
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-all active:scale-95 ${
                      isDisconnected ? 'bg-zinc-600' : 'bg-[#30D158]'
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

        {(isDisconnected || Boolean(getTicketChannel(thread.phoneNumber))) && (
          <span aria-hidden="true" className="opacity-0 select-none h-0 block overflow-hidden">
            {INVISIBLE_SENTINEL_SYMBOL}
          </span>
        )}
      </form>

      <AnimatePresence>
        {showPlusMenu && (
          <PlusMenuDrawer
            disabled={isDisconnected}
            onSelectAttachment={handleAttachmentSend}
            onClose={() => setShowPlusMenu(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
