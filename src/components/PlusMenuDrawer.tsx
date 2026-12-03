import { motion } from 'motion/react';

interface PlusMenuDrawerProps {
  disabled?: boolean;
  onSelectAttachment: (label: string, sampleText: string) => void;
  onClose: () => void;
}

function CameraAppIcon() {
  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r="22" fill="#D1D1D6" />
      <path
        d="M15.5 14.5h3.2l1.4-2h3.8l1.4 2h3.2a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 13 27V17a2.5 2.5 0 0 1 2.5-2.5Z"
        fill="#1C1C1E"
      />
      <circle cx="22" cy="22" r="4.2" fill="#D1D1D6" />
      <circle cx="22" cy="22" r="2.7" fill="#1C1C1E" />
      <circle cx="27.8" cy="17.8" r="1" fill="#D1D1D6" />
    </svg>
  );
}

function PhotosAppIcon() {
  const petals = [
    { angle: 0, color: '#FF9500' },
    { angle: 45, color: '#FFCC00' },
    { angle: 90, color: '#8CE043' },
    { angle: 135, color: '#34C759' },
    { angle: 180, color: '#32ADE6' },
    { angle: 225, color: '#007AFF' },
    { angle: 270, color: '#AF52DE' },
    { angle: 315, color: '#FF2D55' },
  ];

  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r="22" fill="#FFFFFF" />
      {petals.map((p) => (
        <rect
          key={p.angle}
          x="18.5"
          y="7"
          width="7"
          height="12.5"
          rx="3.5"
          fill={p.color}
          opacity="0.88"
          transform={`rotate(${p.angle} 22 22)`}
        />
      ))}
    </svg>
  );
}

function StickersAppIcon() {
  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="stickerGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C39DF9" />
          <stop offset="55%" stopColor="#A9B5FF" />
          <stop offset="100%" stopColor="#72B6FF" />
        </linearGradient>
        <linearGradient id="stickerCurl" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5F7FF" />
          <stop offset="100%" stopColor="#9BC4FF" />
        </linearGradient>
      </defs>
      {/* Main circle clipped diagonally at bottom-right */}
      <path
        d="M22 0 A22 22 0 1 0 42.5 30 C36 28 31 33 28 43.2 A22 22 0 0 0 22 0 Z"
        fill="url(#stickerGrad)"
      />
      <circle cx="22" cy="22" r="22" fill="url(#stickerGrad)" clipPath="url(#stickerClip)" />
      <clipPath id="stickerClip">
        <path d="M0 0 H44 V28 C34 28 28 34 28 44 H0 Z" />
      </clipPath>
      {/* Peeled curled corner */}
      <path
        d="M28 43.2 C28.2 33.5 33.5 28.2 43.2 28 C40 35 35 40 28 43.2 Z"
        fill="url(#stickerCurl)"
      />
    </svg>
  );
}

function AudioAppIcon() {
  const bars = [
    { x: 11, h: 4 },
    { x: 14.5, h: 9 },
    { x: 18, h: 15 },
    { x: 21.5, h: 20 },
    { x: 25, h: 13 },
    { x: 28.5, h: 8 },
    { x: 32, h: 4 },
  ];

  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r="22" fill="#F26752" />
      {bars.map((b) => (
        <rect
          key={b.x}
          x={b.x - 1}
          y={22 - b.h / 2}
          width="2"
          height={b.h}
          rx="1"
          fill="#FFFFFF"
        />
      ))}
    </svg>
  );
}

function StoreAppIcon() {
  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r="22" fill="#46BDF4" />
      <g
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      >
        <line x1="22" y1="12.5" x2="14.2" y2="29.5" />
        <line x1="22" y1="12.5" x2="29.8" y2="29.5" />
        <line x1="12.8" y1="25.5" x2="31.2" y2="25.5" />
      </g>
    </svg>
  );
}

function DigitalTouchAppIcon() {
  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r="22" fill="#000000" />
      <path
        d="M22 33.5 C22 33.5 11.5 26.8 11.5 19.2 C11.5 15.6 14.3 13 17.5 13 C19.5 13 21.2 14.1 22 15.6 C22.8 14.1 24.5 13 26.5 13 C29.7 13 32.5 15.6 32.5 19.2 C32.5 26.8 22 33.5 22 33.5 Z"
        fill="#FF1E56"
      />
      <g transform="rotate(-38 25.5 24.5)">
        <rect x="22" y="21" width="3.2" height="8" rx="1.6" fill="#FFFFFF" />
        <rect x="26.5" y="21" width="3.2" height="8" rx="1.6" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

function LocationAppIcon() {
  return (
    <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
      <circle cx="22" cy="22" r="22" fill="#32D74B" />
      <circle cx="22" cy="22" r="10.5" fill="#FFFFFF" />
      <circle cx="22" cy="22" r="7.2" fill="#0A84FF" />
    </svg>
  );
}

const PLUS_ITEMS = [
  {
    id: 'camera',
    label: 'Cameră',
    renderIcon: () => <CameraAppIcon />,
    sample: '📷 Fotografie atașată',
  },
  {
    id: 'photos',
    label: 'Poze',
    renderIcon: () => <PhotosAppIcon />,
    sample: '🖼️ Poză din galerie',
  },
  {
    id: 'stickers',
    label: 'Abțibilduri',
    renderIcon: () => <StickersAppIcon />,
    sample: '✨',
  },
  {
    id: 'audio',
    label: 'Audio',
    renderIcon: () => <AudioAppIcon />,
    sample: '🎙️ Mesaj vocal (0:07)',
  },
  {
    id: 'store',
    label: 'Store',
    renderIcon: () => <StoreAppIcon />,
    sample: '🛍️ Aplicație recomandată',
  },
  {
    id: 'digital-touch',
    label: 'Digital Touch',
    renderIcon: () => <DigitalTouchAppIcon />,
    sample: '💓',
  },
  {
    id: 'location',
    label: 'Localizare',
    renderIcon: () => <LocationAppIcon />,
    sample: '📍 Locația mea curentă · Centru',
  },
];

export function PlusMenuDrawer({
  disabled = false,
  onSelectAttachment,
  onClose,
}: PlusMenuDrawerProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 bg-black/72 backdrop-blur-[28px] flex flex-col justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Meniu atașamente"
    >
      <div
        className="w-full max-w-md mx-auto lg:ml-[420px] px-7 pb-10 pt-8 flex-1 flex flex-col justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {disabled && (
          <p className="mb-4 text-xs text-zinc-300/80 bg-white/10 rounded-xl px-3.5 py-2">
            Canal neconectat — atașamentul va fi oprit local și nu se va trimite nicăieri.
          </p>
        )}
        <div className="space-y-4">
          {PLUS_ITEMS.map((item, idx) => (
            <motion.button
              key={item.id}
              type="button"
              initial={{ opacity: 0, y: 24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.94 }}
              transition={{
                type: 'spring',
                stiffness: 420,
                damping: 28,
                delay: idx * 0.032,
              }}
              onClick={() => {
                onSelectAttachment(item.label, item.sample);
                onClose();
              }}
              className="w-full flex items-center gap-5 py-1 rounded-2xl hover:bg-white/5 active:scale-[0.97] transition-colors text-left"
            >
              {item.renderIcon()}
              <span className="text-[20px] leading-tight font-normal text-white tracking-[-0.01em]">
                {item.label}
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Subtle iOS home indicator */}
      <div className="pb-2 flex justify-center pointer-events-none">
        <span className="w-32 h-1 rounded-full bg-white/85" />
      </div>
    </motion.div>
  );
}
