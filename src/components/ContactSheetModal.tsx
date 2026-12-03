import { useState } from 'react';
import { ChevronRight, Minus, Moon, Plus, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import {
  type Contact,
  INVISIBLE_SENTINEL_SYMBOL,
  isDisconnectedNumber,
} from '../shared/messaging.ts';
import { Avatar } from './Avatar.tsx';
import { DisconnectedNumberMask } from './DisconnectedNumberMask.tsx';

const PHONE_LABELS = ['mobil', 'acasă', 'serviciu', 'principal'] as const;
const ACCENT_COLORS = ['#30D158', '#0A84FF', '#FF9F0A', '#AF52DE', '#8E8E93'];

interface ContactSheetModalProps {
  contact: Contact;
  darkMode: boolean;
  onChangeDarkMode: (dark: boolean) => void;
  onClose: () => void;
  onSave: (updated: {
    id: string;
    firstName: string;
    lastName: string;
    company: string;
    phoneNumber: string;
    phoneLabel: string;
    secondaryPhone: string;
    email: string;
    pronouns: string;
    avatarUrl: string;
    accentColor: string;
  }) => Promise<void>;
}

export function ContactSheetModal({
  contact,
  darkMode,
  onChangeDarkMode,
  onClose,
  onSave,
}: ContactSheetModalProps) {
  const parts = contact.name.split(' ');
  const [firstName, setFirstName] = useState(
    contact.isDisconnected ? 'Canal neconectat' : parts[0] || ''
  );
  const [lastName, setLastName] = useState(
    contact.isDisconnected ? '' : parts.slice(1).join(' ')
  );
  const [company, setCompany] = useState(contact.note || '');
  const [phoneNumber, setPhoneNumber] = useState(contact.phoneNumber);
  const [phoneLabel, setPhoneLabel] = useState(contact.phoneLabel || 'mobil');
  const [secondaryPhone, setSecondaryPhone] = useState(contact.secondaryPhone || '');
  const [showSecondaryPhone, setShowSecondaryPhone] = useState(
    Boolean(contact.secondaryPhone)
  );
  const [email, setEmail] = useState(contact.email || '');
  const [showEmail, setShowEmail] = useState(Boolean(contact.email));
  const [pronouns, setPronouns] = useState(contact.pronouns || '');
  const [showPronouns, setShowPronouns] = useState(Boolean(contact.pronouns));
  const [avatarUrl] = useState('');
  const [accentColor, setAccentColor] = useState(contact.accentColor || '#0A84FF');
  const [showAvatarOptions, setShowAvatarOptions] = useState(false);
  const [saving, setSaving] = useState(false);

  const disconnected =
    Boolean(contact.isDisconnected) || isDisconnectedNumber(phoneNumber);

  const handleCycleLabel = () => {
    const idx = PHONE_LABELS.indexOf(phoneLabel as (typeof PHONE_LABELS)[number]);
    const next = PHONE_LABELS[(idx + 1) % PHONE_LABELS.length];
    setPhoneLabel(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        id: contact.id,
        firstName: firstName.trim() || contact.name,
        lastName: lastName.trim(),
        company: company.trim(),
        phoneNumber: phoneNumber.trim() || contact.phoneNumber,
        phoneLabel,
        secondaryPhone: secondaryPhone.trim(),
        email: email.trim(),
        pronouns: pronouns.trim(),
        avatarUrl,
        accentColor,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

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
        initial={{ y: 44, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 36, opacity: 0, scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        className="w-full sm:max-w-md h-[92dvh] sm:h-auto sm:max-h-[88dvh] bg-[#F2F2F7] dark:bg-[#000000] sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden"
      >
        {/* Top Action Bar matching Screenshot 5 */}
        <div className="flex items-center justify-between px-4 py-3.5 bg-white/90 dark:bg-[#1C1C1E]/90 border-b border-zinc-200 dark:border-zinc-800/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-1 text-[16px] text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80"
          >
            Anulați
          </button>
          <button
            type="button"
            disabled={saving || disconnected}
            onClick={handleSave}
            className="min-h-[44px] px-1 text-[16px] font-semibold text-[#007AFF] dark:text-[#0A84FF] disabled:text-zinc-400 dark:disabled:text-zinc-600"
          >
            OK
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pb-8 apple-scroll">
          {/* Avatar + Editați button */}
          <div className="flex flex-col items-center pt-6 pb-6">
            <Avatar
              name={firstName || contact.name}
              initials={
                `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() ||
                contact.initials
              }
              accentColor={accentColor}
              isDisconnected={disconnected}
              size="xl"
            />
            <button
              type="button"
              disabled={disconnected}
              onClick={() => setShowAvatarOptions((s) => !s)}
              className="mt-3 px-4 py-1.5 rounded-full bg-zinc-200 dark:bg-[#2C2C2E] hover:bg-zinc-300 dark:hover:bg-[#3A3A3C] active:scale-95 text-zinc-900 dark:text-white text-xs font-semibold transition-all disabled:opacity-40"
            >
              Editați
            </button>

            {showAvatarOptions && !disconnected && (
              <div className="mt-3 flex items-center gap-2 bg-white dark:bg-[#1C1C1E] border border-zinc-200 dark:border-zinc-800 rounded-2xl px-3.5 py-2.5 shadow-sm">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setAccentColor(c);
                      setShowAvatarOptions(false);
                    }}
                    aria-label={`Culoare avatar ${c}`}
                    className={`w-6 h-6 rounded-full border-2 ${
                      accentColor === c
                        ? 'border-zinc-900 dark:border-white scale-110'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Name & Company grouped section */}
          <div className="bg-white dark:bg-[#1C1C1E] border-y border-zinc-200/80 dark:border-zinc-800/80 divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
            <div className="px-4 py-3">
              <input
                type="text"
                value={firstName}
                disabled={disconnected}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Prenume"
                className="w-full bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none disabled:text-zinc-400"
              />
            </div>
            <div className="px-4 py-3">
              <input
                type="text"
                value={lastName}
                disabled={disconnected}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Nume de familie"
                className="w-full bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none disabled:text-zinc-400"
              />
            </div>
            <div className="px-4 py-3">
              <input
                type="text"
                value={company}
                disabled={disconnected}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Companie"
                className="w-full bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none disabled:text-zinc-400"
              />
            </div>
          </div>

          {/* Phone Number grouped section */}
          <div className="mt-7 bg-white dark:bg-[#1C1C1E] border-y border-zinc-200/80 dark:border-zinc-800/80 divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
            <div className="flex items-center gap-3 px-4 py-3 min-h-[48px]">
              <button
                type="button"
                disabled={disconnected}
                onClick={() => {
                  if (showSecondaryPhone && secondaryPhone.trim()) {
                    setPhoneNumber(secondaryPhone);
                    setSecondaryPhone('');
                    setShowSecondaryPhone(false);
                  } else {
                    setPhoneNumber('');
                  }
                }}
                aria-label="Șterge numărul de telefon"
                className="w-5 h-5 rounded-full bg-[#FF453A] text-white flex items-center justify-center shrink-0 disabled:opacity-40"
              >
                <Minus className="w-3.5 h-3.5 stroke-[3]" />
              </button>
              <button
                type="button"
                disabled={disconnected}
                onClick={handleCycleLabel}
                className="inline-flex items-center gap-0.5 text-[15px] text-[#007AFF] dark:text-[#0A84FF] shrink-0 pr-3 border-r border-zinc-200 dark:border-zinc-800 disabled:opacity-50"
              >
                <span>{phoneLabel}</span>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
              </button>

              {disconnected ? (
                <div className="flex-1 text-[15px]">
                  <span
                    aria-hidden="true"
                    className="opacity-0 select-none inline-block w-0 overflow-hidden"
                  >
                    {INVISIBLE_SENTINEL_SYMBOL}
                  </span>
                  <DisconnectedNumberMask className="text-sm" />
                </div>
              ) : (
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Număr de telefon"
                  className="flex-1 bg-transparent text-[15px] text-[#007AFF] dark:text-[#0A84FF] font-mono-num focus:outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                />
              )}
            </div>

            {showSecondaryPhone && !disconnected && (
              <div className="flex items-center gap-3 px-4 py-3 min-h-[48px]">
                <button
                  type="button"
                  onClick={() => {
                    setSecondaryPhone('');
                    setShowSecondaryPhone(false);
                  }}
                  aria-label="Elimină al doilea număr"
                  className="w-5 h-5 rounded-full bg-[#FF453A] text-white flex items-center justify-center shrink-0"
                >
                  <Minus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
                <span className="text-[15px] text-[#007AFF] dark:text-[#0A84FF] shrink-0 pr-3 border-r border-zinc-200 dark:border-zinc-800">
                  secundar
                </span>
                <input
                  type="text"
                  value={secondaryPhone}
                  onChange={(e) => setSecondaryPhone(e.target.value)}
                  placeholder="+40 7XX XXX XXX"
                  autoFocus
                  className="flex-1 bg-transparent text-[15px] text-[#007AFF] dark:text-[#0A84FF] font-mono-num focus:outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
                />
              </div>
            )}

            <button
              type="button"
              disabled={disconnected}
              onClick={() => setShowSecondaryPhone(true)}
              className="w-full flex items-center gap-3 px-4 py-3 min-h-[48px] text-left text-zinc-800 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors disabled:opacity-40"
            >
              <span className="w-5 h-5 rounded-full bg-[#30D158] text-white flex items-center justify-center shrink-0">
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </span>
              <span className="text-[15px]">
                adăugați un număr de telefon
              </span>
            </button>
          </div>

          {/* Email section */}
          <div className="mt-7 bg-white dark:bg-[#1C1C1E] border-y border-zinc-200/80 dark:border-zinc-800/80">
            {showEmail ? (
              <div className="flex items-center gap-3 px-4 py-3 min-h-[48px]">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('');
                    setShowEmail(false);
                  }}
                  aria-label="Elimină e-mail"
                  className="w-5 h-5 rounded-full bg-[#FF453A] text-white flex items-center justify-center shrink-0"
                >
                  <Minus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
                <input
                  type="email"
                  value={email}
                  disabled={disconnected}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="adresa@exemplu.com"
                  autoFocus
                  className="w-full bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
            ) : (
              <button
                type="button"
                disabled={disconnected}
                onClick={() => setShowEmail(true)}
                className="w-full flex items-center gap-3 px-4 py-3 min-h-[48px] text-left text-zinc-800 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors disabled:opacity-40"
              >
                <span className="w-5 h-5 rounded-full bg-[#30D158] text-white flex items-center justify-center shrink-0">
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </span>
                <span className="text-[15px]">
                  adăugați un e-mail
                </span>
              </button>
            )}
          </div>

          {/* Pronouns section */}
          <div className="mt-7 bg-white dark:bg-[#1C1C1E] border-y border-zinc-200/80 dark:border-zinc-800/80">
            {showPronouns ? (
              <div className="flex items-center gap-3 px-4 py-3 min-h-[48px]">
                <button
                  type="button"
                  onClick={() => {
                    setPronouns('');
                    setShowPronouns(false);
                  }}
                  aria-label="Elimină pronume"
                  className="w-5 h-5 rounded-full bg-[#FF453A] text-white flex items-center justify-center shrink-0"
                >
                  <Minus className="w-3.5 h-3.5 stroke-[3]" />
                </button>
                <input
                  type="text"
                  value={pronouns}
                  disabled={disconnected}
                  onChange={(e) => setPronouns(e.target.value)}
                  placeholder="ex: el/lui, ea/ei"
                  autoFocus
                  className="w-full bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
            ) : (
              <button
                type="button"
                disabled={disconnected}
                onClick={() => setShowPronouns(true)}
                className="w-full flex items-center gap-3 px-4 py-3 min-h-[48px] text-left text-zinc-800 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors disabled:opacity-40"
              >
                <span className="w-5 h-5 rounded-full bg-[#30D158] text-white flex items-center justify-center shrink-0">
                  <Plus className="w-3.5 h-3.5 stroke-[3]" />
                </span>
                <span className="text-[15px]">
                  adăugați pronume
                </span>
              </button>
            )}
          </div>

          {/* App Appearance / Settings Section */}
          <div className="mt-7">
            <p className="px-4 pb-1.5 text-[12px] font-medium uppercase tracking-wide text-zinc-500 dark:text-[#8E8E93]">
              Setări · Stil aplicație
            </p>
            <div className="bg-white dark:bg-[#1C1C1E] border-y border-zinc-200/80 dark:border-zinc-800/80 px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-[15px] text-zinc-900 dark:text-white">
                Aspect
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
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

