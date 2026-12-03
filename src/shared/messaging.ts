export type MessageDirection = 'sent' | 'received';
export type MessageDeliveryStatus = 'delivered' | 'read' | 'not_sent_disconnected';
export type MessageChannel = 'imessage' | 'sms' | 'unconnected';

export interface Contact {
  id: string;
  name: string;
  phoneNumber: string;
  phoneLabel?: string;
  secondaryPhone?: string;
  email?: string;
  pronouns?: string;
  avatarUrl?: string;
  initials: string;
  accentColor: string;
  isDisconnected?: boolean;
  note?: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderNumber: string;
  recipientNumber: string;
  body: string;
  direction: MessageDirection;
  timestamp: string;
  status: MessageDeliveryStatus;
  channel: MessageChannel;
  tapback?: 'heart' | 'thumbsup' | 'laugh' | 'exclaim';
}

export interface ConversationThread {
  id: string;
  contactId?: string;
  title: string;
  phoneNumber: string;
  isDisconnected: boolean;
  pinned?: boolean;
  unreadCount: number;
  lastMessagePreview: string;
  lastMessageAt: string;
  channel: MessageChannel;
}

export interface CallRecord {
  id: string;
  contactName: string;
  phoneNumber: string;
  direction: 'incoming' | 'outgoing' | 'missed' | 'failed';
  durationLabel: string;
  timestamp: string;
  isDisconnected?: boolean;
}

export interface PhoneIdentity {
  ownerName: string;
  phoneNumber: string;
  avatarUrl?: string;
  accentColor?: string;
}

export const DISCONNECTED_NUMBERS = ['7000', '7001'] as const;
export const INVISIBLE_SENTINEL_SYMBOL = '&';

export function stripPhoneFormatting(input: string): string {
  return input.replace(/[\s\-().]/g, '').trim();
}

export function isDisconnectedNumber(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return false;
  if (trimmed === INVISIBLE_SENTINEL_SYMBOL || trimmed.includes('\u200B&')) {
    return true;
  }
  const stripped = stripPhoneFormatting(trimmed);
  const withoutPlus = stripped.startsWith('+') ? stripped.slice(1) : stripped;
  return (
    withoutPlus === '7000' ||
    withoutPlus === '7001' ||
    withoutPlus === '407000' ||
    withoutPlus === '407001'
  );
}

export function resolveMessagingAddress(input: string): string {
  if (isDisconnectedNumber(input)) {
    return INVISIBLE_SENTINEL_SYMBOL;
  }
  return input.trim();
}

export function formatPhoneForDisplay(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (isDisconnectedNumber(trimmed)) {
    return INVISIBLE_SENTINEL_SYMBOL;
  }
  return trimmed;
}

export function createThreadIdFromNumber(phoneNumber: string): string {
  if (isDisconnectedNumber(phoneNumber)) {
    const stripped = stripPhoneFormatting(phoneNumber).replace(/^\+/, '');
    if (stripped.endsWith('7000')) return 'thread-7000';
    if (stripped.endsWith('7001')) return 'thread-7001';
    return 'thread-disconnected-sentinel';
  }
  const clean = stripPhoneFormatting(phoneNumber).replace(/[^a-zA-Z0-9+]/g, '');
  return `thread-${clean}`;
}

export type TicketChannel = '7000' | '7001';
export type TicketTransportType = 'Troleibuz' | 'Autobuz' | 'Microbuz';
export type TicketStatus = 'active' | 'expired';
export type TicketSource = 'app' | 'sms';

export interface SharedTicketRecord {
  id: string;
  ownerId: string;
  boardNumber: string;
  ticketNumber: string;
  city: string;
  transportType: TicketTransportType;
  priceMdl: number;
  status: TicketStatus;
  source: TicketSource;
  dateTimeLabel: string;
  validWindowLabel: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export function getTicketChannel(input: string): TicketChannel | null {
  const stripped = stripPhoneFormatting(input).replace(/^\+/, '');
  if (stripped === '7000' || stripped === '407000') return '7000';
  if (stripped === '7001' || stripped === '407001') return '7001';
  return null;
}

export function getTicketChannelForBoardNumber(boardNumber: string): TicketChannel {
  return /^0\d{3}$/.test(boardNumber.trim()) ? '7001' : '7000';
}

export function formatTicketTextFromDates(params: {
  ticketNumber: string;
  boardNumber: string;
  priceMdl?: number;
  createdAtMs: number;
  expiresAtMs: number;
}): {
  ticketText: string;
  dateTimeLabel: string;
  validWindowLabel: string;
} {
  const start = new Date(params.createdAtMs);
  const end = new Date(params.expiresAtMs);

  const dd = String(start.getDate()).padStart(2, '0');
  const mm = String(start.getMonth() + 1).padStart(2, '0');
  const yyyy = start.getFullYear();

  const startHour = String(start.getHours()).padStart(2, '0');
  const startMin = String(start.getMinutes()).padStart(2, '0');
  const endHour = String(end.getHours()).padStart(2, '0');
  const endMin = String(end.getMinutes()).padStart(2, '0');

  const price = Number.isFinite(params.priceMdl) ? params.priceMdl : 7;

  return {
    dateTimeLabel: `${dd}.${mm}.${yyyy} ${startHour}:${startMin}`,
    validWindowLabel: `Valabil 1 ora (de la ${startHour}:${startMin} pina la ${endHour}:${endMin})`,
    ticketText: [
      'Bilet electronic nr.',
      params.ticketNumber,
      `${dd}.${mm}.${yyyy}`,
      `Valabil 1 ora (de la ${startHour}:${startMin}`,
      `pina la ${endHour}:${endMin})`,
      `Pret ${price} MDL`,
      `Numar de bord ${params.boardNumber}`,
    ].join('\n'),
  };
}

export function buildElectronicTicketReply(
  channel: TicketChannel,
  rawInput: string,
  now: Date = new Date()
): {
  valid: boolean;
  ticketText: string;
  boardNumber?: string;
  ticketNumber?: string;
  createdAtMs?: number;
  expiresAtMs?: number;
  dateTimeLabel?: string;
  validWindowLabel?: string;
  transportType?: TicketTransportType;
  priceMdl?: number;
  city?: string;
} {
  const code = rawInput.trim();
  const isValidFor7000 = channel === '7000' && /^[1-9]\d{3}$/.test(code);
  const isValidFor7001 = channel === '7001' && /^0\d{3}$/.test(code);

  if (!isValidFor7000 && !isValidFor7001) {
    return {
      valid: false,
      ticketText: 'Acest bilet nu a fost emis.',
    };
  }

  const suffix5 = String(Math.floor(10000 + Math.random() * 90000));
  const ticketNumber = `${code}${suffix5}`;
  const createdAtMs = now.getTime();
  const expiresAtMs = createdAtMs + 60 * 60_000;
  const priceMdl = 7;

  const formatted = formatTicketTextFromDates({
    ticketNumber,
    boardNumber: code,
    priceMdl,
    createdAtMs,
    expiresAtMs,
  });

  return {
    valid: true,
    ticketText: formatted.ticketText,
    boardNumber: code,
    ticketNumber,
    createdAtMs,
    expiresAtMs,
    dateTimeLabel: formatted.dateTimeLabel,
    validWindowLabel: formatted.validWindowLabel,
    transportType: channel === '7000' ? 'Troleibuz' : 'Autobuz',
    priceMdl,
    city: 'Chișinău',
  };
}


