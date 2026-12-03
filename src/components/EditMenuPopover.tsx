import { useState } from 'react';
import { type User } from 'firebase/auth';
import {
  CheckCircle2,
  CircleUserRound,
  LogIn,
  LogOut,
  Moon,
  Pin,
  RotateCcw,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { type ConversationThread, type PhoneIdentity } from '../shared/messaging.ts';
import { Avatar } from './Avatar.tsx';

export type EditPopoverAction =
  | 'select'
  | 'pin'
  | 'profile'
  | 'recently_deleted';

interface EditMenuPopoverProps {
  onSelectAction: (action: EditPopoverAction) => void;
  onClose: () => void;
}

export function EditMenuPopover({
  onSelectAction,
  onClose,
}: EditMenuPopoverProps) {
  const items: {
    action: EditPopoverAction;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      action: 'select',
      label: 'Selectați mesaje',
      icon: <CheckCircle2 className="w-5 h-5 stroke-[1.75]" />,
    },
    {
      action: 'pin',
      label: 'Editați conversațiile fixate',
      icon: <Pin className="w-5 h-5 stroke-[1.75]" />,
    },
    {
      action: 'profile',
      label: 'Configurați numele și poza',
      icon: <CircleUserRound className="w-5 h-5 stroke-[1.75]" />,
    },
    {
      action: 'recently_deleted',
      label: 'Afișați mesajele șterse recent',
      icon: <Trash2 className="w-5 h-5 stroke-[1.75]" />,
    },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        role="menu"
        aria-label="Opțiuni editare mesaje"
        initial={{ opacity: 0, scale: 0.84, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.86, y: -6 }}
        transition={{ type: 'spring', stiffness: 460, damping: 30 }}
        className="origin-top-left absolute left-4 top-12 z-50 w-[268px] rounded-2xl bg-white/95 dark:bg-[#252527]/95 backdrop-blur-2xl border border-zinc-200/80 dark:border-white/10 shadow-2xl overflow-hidden divide-y divide-zinc-200/80 dark:divide-white/10"
      >
        {items.map((item) => (
          <button
            key={item.action}
            type="button"
            role="menuitem"
            onClick={() => {
              onSelectAction(item.action);
              onClose();
            }}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-[15px] leading-snug text-zinc-950 dark:text-white hover:bg-zinc-100/80 dark:hover:bg-white/10 active:bg-zinc-200/70 dark:active:bg-white/15 transition-colors"
          >
            <span className="flex-1">{item.label}</span>
            <span className="text-zinc-600 dark:text-zinc-200 shrink-0">{item.icon}</span>
          </button>
        ))}
      </motion.div>
    </>
  );
}

interface ProfileSetupModalProps {
  identity: PhoneIdentity;
  darkMode: boolean;
  onChangeDarkMode: (dark: boolean) => void;
  firebaseUser: User | null;
  authLoading: boolean;
  authError: string | null;
  onConnectGoogle: () => void;
  onSignOutGoogle: () => void;
  onSave: (updated: {
    ownerName: string;
    avatarUrl?: string;
    accentColor?: string;
  }) => void;
  onClose: () => void;
}

const PROFILE_COLORS = ['#30D158', '#0A84FF', '#FF9F0A', '#AF52DE', '#8E8E93'];

export function ProfileSetupModal({
  identity,
  darkMode,
  onChangeDarkMode,
  firebaseUser,
  authLoading,
  authError,
  onConnectGoogle,
  onSignOutGoogle,
  onSave,
  onClose,
}: ProfileSetupModalProps) {
  const [name, setName] = useState(identity.ownerName);
  const [accentColor, setAccentColor] = useState(identity.accentColor || '#30D158');

  const initials = name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'TM';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 30, opacity: 0, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        className="w-full sm:max-w-sm bg-white dark:bg-[#1C1C1E] rounded-t-3xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] text-[15px] text-[#007AFF] dark:text-[#0A84FF]"
          >
            Anulați
          </button>
          <span className="text-[15px] font-semibold text-zinc-950 dark:text-white">
            Profil și setări
          </span>
          <button
            type="button"
            onClick={() => {
              onSave({
                ownerName: name.trim() || identity.ownerName,
                accentColor,
              });
              onClose();
            }}
            className="min-h-[40px] text-[15px] font-semibold text-[#007AFF] dark:text-[#0A84FF]"
          >
            OK
          </button>
        </div>

        <div className="p-6 flex flex-col items-center gap-4">
          <Avatar
            name={name || 'Profil'}
            initials={initials}
            accentColor={accentColor}
            size="xl"
          />

          <div className="flex items-center gap-2">
            {PROFILE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAccentColor(c)}
                aria-label={`Culoare profil ${c}`}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  accentColor === c
                    ? 'border-zinc-900 dark:border-white scale-110'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Numele tău"
            className="w-full h-11 px-4 rounded-xl bg-zinc-100 dark:bg-[#2C2C2E] text-zinc-950 dark:text-white text-center text-[15px] focus:outline-2 focus:outline-[#007AFF]"
          />

          <div className="w-full pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
            <span className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300">
              Stil aplicație
            </span>
            <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-[#2C2C2E] gap-1">
              <button
                type="button"
                onClick={() => onChangeDarkMode(false)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  !darkMode
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Alb</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeDarkMode(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  darkMode
                    ? 'bg-[#3A3A3C] text-white shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Întunecat</span>
              </button>
            </div>
          </div>

          <div className="w-full pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-zinc-700 dark:text-zinc-300">
                  Sincronizare My Orange
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {firebaseUser?.email || 'Biletele 7000 / 7001'}
                </p>
              </div>
              {firebaseUser ? (
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onSignOutGoogle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-[#2C2C2E] text-xs font-semibold text-[#FF453A] hover:opacity-85 disabled:opacity-50 shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Deconectează</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onConnectGoogle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#007AFF] dark:bg-[#0A84FF] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{authLoading ? 'Se conectează…' : 'Conectează Google'}</span>
                </button>
              )}
            </div>
            {authError && (
              <p className="text-[11px] text-[#FF453A] leading-snug">{authError}</p>
            )}
          </div>

          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
            {identity.phoneNumber}
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface RecentlyDeletedModalProps {
  deletedThreads: ConversationThread[];
  onRestore: (threadId: string) => void;
  onPurgeAll: () => void;
  onClose: () => void;
}

export function RecentlyDeletedModal({
  deletedThreads,
  onRestore,
  onPurgeAll,
  onClose,
}: RecentlyDeletedModalProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-black/45 dark:bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ y: 40, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 30, opacity: 0, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        className="w-full sm:max-w-md bg-white dark:bg-[#1C1C1E] rounded-t-3xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden max-h-[80dvh] flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <span className="text-[15px] font-semibold text-zinc-950 dark:text-white">
            Șterse recent
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 apple-scroll">
          {deletedThreads.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              Nu există conversații șterse recent.
            </p>
          ) : (
            deletedThreads.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-zinc-100 dark:bg-[#2C2C2E]/70"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                    {t.isDisconnected ? 'Canal neconectat' : t.title}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {t.lastMessagePreview}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRestore(t.id)}
                  className="px-3 h-9 rounded-xl bg-[#007AFF] dark:bg-[#0A84FF] text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Recuperează</span>
                </button>
              </div>
            ))
          )}
        </div>

        {deletedThreads.length > 0 && (
          <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-end shrink-0">
            <button
              type="button"
              onClick={onPurgeAll}
              className="text-xs font-medium text-[#FF453A] hover:underline"
            >
              Șterge definitiv tot
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

