import { PhoneOff, User } from 'lucide-react';
import { INVISIBLE_SENTINEL_SYMBOL } from '../shared/messaging.ts';

interface AvatarProps {
  name: string;
  initials: string;
  avatarUrl?: string;
  accentColor?: string;
  isDisconnected?: boolean;
  silhouette?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-20 h-20 text-2xl',
};

export function Avatar({
  name,
  initials,
  accentColor = '#636366',
  isDisconnected = false,
  silhouette = false,
  size = 'md',
}: AvatarProps) {
  if (isDisconnected) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} rounded-full bg-zinc-800 text-zinc-400 flex items-center justify-center shrink-0 relative`}
        title="Neconectat la mesagerie"
      >
        <span aria-hidden="true" className="opacity-0 select-none absolute pointer-events-none">
          {INVISIBLE_SENTINEL_SYMBOL}
        </span>
        <PhoneOff className="w-4 h-4" />
      </div>
    );
  }

  if (silhouette) {
    return (
      <div
        aria-label={name}
        className={`${SIZE_CLASSES[size]} rounded-full bg-[#9C9EA4] dark:bg-[#636366] text-white flex items-center justify-center shrink-0 overflow-hidden`}
      >
        <User className={size === 'xl' ? 'w-11 h-11 translate-y-1 fill-current' : 'w-6 h-6 translate-y-0.5 fill-current'} />
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      style={{ backgroundColor: accentColor }}
      className={`${SIZE_CLASSES[size]} rounded-full text-white font-medium flex items-center justify-center shrink-0 tracking-tight`}
    >
      {initials}
    </div>
  );
}

