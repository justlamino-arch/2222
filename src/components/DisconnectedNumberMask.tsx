import { INVISIBLE_SENTINEL_SYMBOL } from '../shared/messaging.ts';

interface DisconnectedNumberMaskProps {
  className?: string;
}

/**
 * Renders the invisible '&' sentinel instead of exposing a real phone number
 * for disconnected destinations (7000 and 7001).
 */
export function DisconnectedNumberMask({ className = '' }: DisconnectedNumberMaskProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 ${className}`}>
      <span
        aria-hidden="true"
        data-sentinel="invisible-ampersand"
        className="opacity-0 select-none inline-block w-0 overflow-hidden pointer-events-none"
      >
        {INVISIBLE_SENTINEL_SYMBOL}
      </span>
      <span>Neconectat la mesagerie</span>
    </span>
  );
}
