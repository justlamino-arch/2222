import { Bell, BellOff, MessageSquareDot, Pin, PinOff, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { type ChatMessage, type ConversationThread } from '../shared/messaging.ts';
import { DisconnectedNumberMask } from './DisconnectedNumberMask.tsx';

interface ThreadContextModalProps {
  thread: ConversationThread;
  messages: ChatMessage[];
  isMuted: boolean;
  onTogglePin: () => void;
  onToggleUnread: () => void;
  onToggleMute: () => void;
  onDelete: () => void;
  onOpenThread: () => void;
  onClose: () => void;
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

export function ThreadContextModal({
  thread,
  messages,
  isMuted,
  onTogglePin,
  onToggleUnread,
  onToggleMute,
  onDelete,
  onOpenThread,
  onClose,
}: ThreadContextModalProps) {
  const previewMessages = messages.slice(-10);

  const formatDateGroup = (iso: string) => {
    const d = new Date(iso);
    const weekday = d.toLocaleDateString('ro-RO', { weekday: 'short' });
    const dayMonth = d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
    const time = d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
    return `${weekday}, ${dayMonth}, ${time}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-2xl flex flex-col justify-end sm:justify-center p-3.5 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Previzualizare conversație ${thread.title}`}
    >
      <div
        className="w-full max-w-[390px] mx-auto flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Live Conversation Preview Card matching Screenshot */}
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.9, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 12 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          onClick={() => {
            onOpenThread();
            onClose();
          }}
          className="w-full text-left rounded-[26px] bg-white dark:bg-[#161618] border border-zinc-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[55dvh]"
        >
          <div className="px-3.5 pt-3 pb-1 text-center shrink-0">
            <p className="text-[11px] font-medium text-[#8E8E93]">
              {thread.isDisconnected ? (
                <DisconnectedNumberMask className="justify-center" />
              ) : (
                'Mesaj text · SMS'
              )}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto px-3.5 pb-4 space-y-1.5 apple-scroll">
            {previewMessages.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#8E8E93]">
                {thread.isDisconnected
                  ? 'Canal neconectat la mesagerie'
                  : 'Niciun mesaj încă'}
              </p>
            ) : (
              previewMessages.map((msg, idx) => {
                const isSent = msg.direction === 'sent';
                const prev = previewMessages[idx - 1];
                const next = previewMessages[idx + 1];
                const isLastInGroup = !next || next.direction !== msg.direction;
                const showDate =
                  !prev ||
                  new Date(msg.timestamp).getTime() - new Date(prev.timestamp).getTime() >
                    15 * 60_000;
                const emojiOnly =
                  msg.status !== 'not_sent_disconnected' && isStandaloneEmoji(msg.body);

                const bubbleClass =
                  msg.status === 'not_sent_disconnected'
                    ? 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                    : isSent
                    ? 'bg-[#30D158] text-white'
                    : 'bg-[#E9E9EB] dark:bg-[#262629] text-zinc-950 dark:text-white';

                return (
                  <div key={msg.id} className="space-y-1">
                    {showDate && (
                      <div className="text-center py-1">
                        <span className="text-[11px] font-medium text-[#8E8E93] tabular-nums">
                          {formatDateGroup(msg.timestamp)}
                        </span>
                      </div>
                    )}
                    <div className={`flex ${isSent ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={
                          emojiOnly
                            ? 'text-4xl leading-none py-0.5 px-1'
                            : `max-w-[82%] px-3.5 py-2 rounded-[18px] text-[14px] leading-snug ${bubbleClass} ${
                                isLastInGroup
                                  ? isSent
                                    ? 'bubble-sent'
                                    : 'bubble-received'
                                  : ''
                              }`
                        }
                      >
                        {renderMessageBody(msg.body)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.button>

        {/* Bottom Context Menu matching Screenshot 1:1 */}
        <motion.div
          role="menu"
          initial={{ opacity: 0, scale: 0.86, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.88, y: -8 }}
          transition={{ type: 'spring', stiffness: 460, damping: 30, delay: 0.03 }}
          className="origin-top-left w-[260px] rounded-2xl bg-white/95 dark:bg-[#252527]/95 backdrop-blur-2xl border border-zinc-200/80 dark:border-white/10 shadow-2xl overflow-hidden divide-y divide-zinc-200/80 dark:divide-white/10"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onTogglePin();
              onClose();
            }}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-[15px] text-zinc-950 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 active:bg-zinc-200 dark:active:bg-white/15 transition-colors"
          >
            <span>{thread.pinned ? 'Anulați fixarea' : 'Fixați'}</span>
            {thread.pinned ? (
              <PinOff className="w-[18px] h-[18px] text-zinc-700 dark:text-zinc-200 stroke-[1.75]" />
            ) : (
              <Pin className="w-[18px] h-[18px] text-zinc-700 dark:text-zinc-200 stroke-[1.75]" />
            )}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleUnread();
              onClose();
            }}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-[15px] text-zinc-950 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 active:bg-zinc-200 dark:active:bg-white/15 transition-colors"
          >
            <span>
              {thread.unreadCount > 0
                ? 'Marcați drept citită'
                : 'Marcați drept necitită'}
            </span>
            <MessageSquareDot className="w-[18px] h-[18px] text-zinc-700 dark:text-zinc-200 stroke-[1.75]" />
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleMute();
              onClose();
            }}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-[15px] text-zinc-950 dark:text-white hover:bg-zinc-100 dark:hover:bg-white/10 active:bg-zinc-200 dark:active:bg-white/15 transition-colors"
          >
            <span>{isMuted ? 'Afișați alertele' : 'Ascundeți alertele'}</span>
            {isMuted ? (
              <Bell className="w-[18px] h-[18px] text-zinc-700 dark:text-zinc-200 stroke-[1.75]" />
            ) : (
              <BellOff className="w-[18px] h-[18px] text-zinc-700 dark:text-zinc-200 stroke-[1.75]" />
            )}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onDelete();
              onClose();
            }}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-[15px] text-[#FF3B30] dark:text-[#FF453A] hover:bg-zinc-100 dark:hover:bg-white/10 active:bg-zinc-200 dark:active:bg-white/15 transition-colors"
          >
            <span>Ștergeți</span>
            <Trash2 className="w-[18px] h-[18px] text-[#FF3B30] dark:text-[#FF453A] stroke-[1.75]" />
          </button>
        </motion.div>
      </div>

      {/* Bottom home indicator */}
      <div className="pt-4 pb-1 flex justify-center pointer-events-none sm:hidden">
        <span className="w-32 h-1 rounded-full bg-white/85" />
      </div>
    </motion.div>
  );
}
