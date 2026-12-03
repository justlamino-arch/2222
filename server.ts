import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  type CallRecord,
  type ChatMessage,
  type Contact,
  type ConversationThread,
  type PhoneIdentity,
  createThreadIdFromNumber,
  isDisconnectedNumber,
} from './src/shared/messaging.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ownerIdentity: PhoneIdentity = {
  ownerName: 'Telefonul Meu',
  phoneNumber: '+40 721 000 100',
};

const contacts: Contact[] = [
  {
    id: 'contact-sergiu',
    name: 'Sergiu',
    phoneNumber: '+373 (60) 844006',
    initials: 'S',
    accentColor: '#30D158',
    note: 'SMS activ',
  },
  {
    id: 'contact-orange',
    name: 'Orange',
    phoneNumber: '+40 744 000 300',
    initials: 'OR',
    accentColor: '#636366',
    note: 'Operator mobil',
  },
  {
    id: 'contact-elena',
    name: 'Elena Ionescu',
    phoneNumber: '+40 722 418 903',
    initials: 'EI',
    accentColor: '#0A84FF',
    note: 'SMS activ',
  },
  {
    id: 'contact-laur',
    name: 'Laur',
    phoneNumber: '+40 744 812 309',
    initials: 'L',
    accentColor: '#636366',
    note: 'Coleg',
  },
  {
    id: 'contact-maria',
    name: 'Maria Radu',
    phoneNumber: '+40 731 509 214',
    initials: 'MR',
    accentColor: '#30D158',
    note: 'Familie',
  },
  {
    id: 'contact-7000',
    name: '7000',
    phoneNumber: '7000',
    initials: '70',
    accentColor: '#9C9EA4',
    isDisconnected: false,
    note: 'Bilete transport',
  },
  {
    id: 'contact-7001',
    name: '7001',
    phoneNumber: '7001',
    initials: '70',
    accentColor: '#9C9EA4',
    isDisconnected: false,
    note: 'Bilete transport (cod cu 0)',
  },
];

const now = Date.now();
const minutesAgo = (mins: number) => new Date(now - mins * 60_000).toISOString();

const threads: ConversationThread[] = [
  {
    id: 'thread-7000',
    contactId: 'contact-7000',
    title: '7000',
    phoneNumber: '7000',
    isDisconnected: false,
    unreadCount: 0,
    lastMessagePreview: 'Bilet electronic nr. 219267153 · Numar de bord 2192',
    lastMessageAt: minutesAgo(1),
    channel: 'sms',
  },
  {
    id: 'thread-7001',
    contactId: 'contact-7001',
    title: '7001',
    phoneNumber: '7001',
    isDisconnected: false,
    unreadCount: 0,
    lastMessagePreview: 'Bilet electronic nr. 094084488 · Numar de bord 0940',
    lastMessageAt: minutesAgo(2),
    channel: 'sms',
  },
  {
    id: 'thread-+37360844006',
    contactId: 'contact-sergiu',
    title: 'Sergiu',
    phoneNumber: '+373 (60) 844006',
    isDisconnected: false,
    pinned: true,
    unreadCount: 0,
    lastMessagePreview: 'Un pochitto',
    lastMessageAt: minutesAgo(3),
    channel: 'sms',
  },
  {
    id: 'thread-+40744000300',
    contactId: 'contact-orange',
    title: 'Orange',
    phoneNumber: '+40 744 000 300',
    isDisconnected: false,
    unreadCount: 1,
    lastMessagePreview:
      'Ai primit 25 Puncte de Fidelitate. În total ai 380 puncte disponibile în cont.',
    lastMessageAt: minutesAgo(18),
    channel: 'sms',
  },
  {
    id: 'thread-+40722418903',
    contactId: 'contact-elena',
    title: 'Elena Ionescu',
    phoneNumber: '+40 722 418 903',
    isDisconnected: false,
    unreadCount: 1,
    lastMessagePreview: 'Ne vedem la 18:30 la cafeneaua de lângă parc?',
    lastMessageAt: minutesAgo(45),
    channel: 'sms',
  },
  {
    id: 'thread-+40744812309',
    contactId: 'contact-laur',
    title: 'Laur',
    phoneNumber: '+40 744 812 309',
    isDisconnected: false,
    unreadCount: 1,
    lastMessagePreview: 'Ai avut 1 apel de la această persoană astăzi la 11:26.',
    lastMessageAt: minutesAgo(125),
    channel: 'sms',
  },
  {
    id: 'thread-+40731509214',
    contactId: 'contact-maria',
    title: 'Maria Radu',
    phoneNumber: '+40 731 509 214',
    isDisconnected: false,
    unreadCount: 0,
    lastMessagePreview: 'Super, ajung și eu imediat!',
    lastMessageAt: minutesAgo(260),
    channel: 'sms',
  },
];

const messages: ChatMessage[] = [
  {
    id: 'msg-7000-1',
    threadId: 'thread-7000',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '7000',
    body: '2424',
    direction: 'sent',
    timestamp: minutesAgo(69),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-7000-2',
    threadId: 'thread-7000',
    senderNumber: '7000',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Solicitarea este in curs de procesare.',
    direction: 'received',
    timestamp: minutesAgo(69),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-7000-3',
    threadId: 'thread-7000',
    senderNumber: '7000',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Bilet electronic nr.\n242486222\n03.12.2026\nValabil 1 ora (de la 15:18\npina la 16:18)\nPret 7 MDL\nNumar de bord 2424',
    direction: 'received',
    timestamp: minutesAgo(68),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-7000-4',
    threadId: 'thread-7000',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '7000',
    body: '2192',
    direction: 'sent',
    timestamp: minutesAgo(2),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-7000-5',
    threadId: 'thread-7000',
    senderNumber: '7000',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Solicitarea este in curs de procesare.',
    direction: 'received',
    timestamp: minutesAgo(2),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-7000-6',
    threadId: 'thread-7000',
    senderNumber: '7000',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Bilet electronic nr.\n219267153\n03.12.2026\nValabil 1 ora (de la 16:26\npina la 17:26)\nPret 7 MDL\nNumar de bord 2192',
    direction: 'received',
    timestamp: minutesAgo(1),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-7001-1',
    threadId: 'thread-7001',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '7001',
    body: '0939',
    direction: 'sent',
    timestamp: minutesAgo(1440),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-7001-2',
    threadId: 'thread-7001',
    senderNumber: '7001',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Solicitarea este in curs de procesare.',
    direction: 'received',
    timestamp: minutesAgo(1440),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-7001-3',
    threadId: 'thread-7001',
    senderNumber: '7001',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Bilet electronic nr.\n093955947\n23.11.2026\nValabil 1 ora (de la 17:48\npina la 18:48)\nPret 7 MDL\nNumar de bord 0939',
    direction: 'received',
    timestamp: minutesAgo(1439),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-7001-4',
    threadId: 'thread-7001',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '7001',
    body: '0940',
    direction: 'sent',
    timestamp: minutesAgo(3),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-7001-5',
    threadId: 'thread-7001',
    senderNumber: '7001',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Solicitarea este in curs de procesare.',
    direction: 'received',
    timestamp: minutesAgo(3),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-7001-6',
    threadId: 'thread-7001',
    senderNumber: '7001',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Bilet electronic nr.\n094084488\n24.11.2026\nValabil 1 ora (de la 17:34\npina la 18:34)\nPret 7 MDL\nNumar de bord 0940',
    direction: 'received',
    timestamp: minutesAgo(2),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-s1',
    threadId: 'thread-+37360844006',
    senderNumber: '+373 (60) 844006',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Băi, nu ai văzut un carnet albastru acasă?',
    direction: 'received',
    timestamp: minutesAgo(95),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-s2',
    threadId: 'thread-+37360844006',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '+373 (60) 844006',
    body: 'Nu n-am văzut',
    direction: 'sent',
    timestamp: minutesAgo(92),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-s3',
    threadId: 'thread-+37360844006',
    senderNumber: '+373 (60) 844006',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Sunt la pereche',
    direction: 'received',
    timestamp: minutesAgo(38),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-s4',
    threadId: 'thread-+37360844006',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '+373 (60) 844006',
    body: 'Când vii',
    direction: 'sent',
    timestamp: minutesAgo(36),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-s5',
    threadId: 'thread-+37360844006',
    senderNumber: '+373 (60) 844006',
    recipientNumber: ownerIdentity.phoneNumber,
    body: '9:45 termin',
    direction: 'received',
    timestamp: minutesAgo(34),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-s6',
    threadId: 'thread-+37360844006',
    senderNumber: '+373 (60) 844006',
    recipientNumber: ownerIdentity.phoneNumber,
    body: '💀',
    direction: 'received',
    timestamp: minutesAgo(33),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-s7',
    threadId: 'thread-+37360844006',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '+373 (60) 844006',
    body: 'Strășnic',
    direction: 'sent',
    timestamp: minutesAgo(8),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-s8',
    threadId: 'thread-+37360844006',
    senderNumber: '+373 (60) 844006',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Am I cooked chat?',
    direction: 'received',
    timestamp: minutesAgo(5),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-s9',
    threadId: 'thread-+37360844006',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '+373 (60) 844006',
    body: 'Un pochitto',
    direction: 'sent',
    timestamp: minutesAgo(3),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-o1',
    threadId: 'thread-+40744000300',
    senderNumber: '+40 744 000 300',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Ai primit 25 Puncte de Fidelitate. În total ai 380 puncte disponibile în cont.',
    direction: 'received',
    timestamp: minutesAgo(18),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-1',
    threadId: 'thread-+40722418903',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '+40 722 418 903',
    body: 'Bună Elena! Ai reușit să ajungi în centru?',
    direction: 'sent',
    timestamp: minutesAgo(55),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-2',
    threadId: 'thread-+40722418903',
    senderNumber: '+40 722 418 903',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Da, tocmai am terminat ședința. Ne vedem la 18:30 la cafeneaua de lângă parc?',
    direction: 'received',
    timestamp: minutesAgo(45),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-l1',
    threadId: 'thread-+40744812309',
    senderNumber: '+40 744 812 309',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Ai avut 1 apel de la această persoană astăzi la 11:26.',
    direction: 'received',
    timestamp: minutesAgo(125),
    status: 'delivered',
    channel: 'sms',
  },
  {
    id: 'msg-6',
    threadId: 'thread-+40731509214',
    senderNumber: ownerIdentity.phoneNumber,
    recipientNumber: '+40 731 509 214',
    body: 'Luăm cina împreună diseară?',
    direction: 'sent',
    timestamp: minutesAgo(275),
    status: 'read',
    channel: 'sms',
  },
  {
    id: 'msg-7',
    threadId: 'thread-+40731509214',
    senderNumber: '+40 731 509 214',
    recipientNumber: ownerIdentity.phoneNumber,
    body: 'Super, ajung și eu imediat!',
    direction: 'received',
    timestamp: minutesAgo(260),
    status: 'read',
    channel: 'sms',
  },
];

const callRecords: CallRecord[] = [
  {
    id: 'call-1',
    contactName: 'Elena Ionescu',
    phoneNumber: '+40 722 418 903',
    direction: 'incoming',
    durationLabel: '04:18',
    timestamp: minutesAgo(95),
  },
  {
    id: 'call-2',
    contactName: 'Andrei Popescu',
    phoneNumber: '+40 744 812 309',
    direction: 'outgoing',
    durationLabel: '01:52',
    timestamp: minutesAgo(190),
  },
  {
    id: 'call-3',
    contactName: 'Maria Radu',
    phoneNumber: '+40 731 509 214',
    direction: 'missed',
    durationLabel: 'Apel pierdut',
    timestamp: minutesAgo(360),
  },
];

type SseClient = express.Response;
const sseClients = new Set<SseClient>();

function broadcastEvent(event: string, payload: unknown) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    client.write(data);
  }
}

const autoReplyPool: Record<string, string[]> = {
  '+373 (60) 844006': [
    'Am văzut, ne auzim imediat după curs!',
    'Hai că termin în 10 minute.',
    'Super, mulțumesc!',
  ],
  '+40 722 418 903': [
    'Perfect, am notat! Ne auzim când ajungi.',
    'Super, îți păstrez o masă la terasă.',
    'Mulțumesc mult, pe curând!',
  ],
  '+40 744 812 309': [
    'Am primit mesajul, verific acum și revin.',
    'Mulțumesc pentru confirmare!',
  ],
  '+40 731 509 214': [
    'Sună foarte bine, abia aștept!',
    'Am văzut mesajul, îți scriu imediat ce ies.',
  ],
  '+40 744 000 300': [
    'Mesaj automat Orange: solicitarea dumneavoastră a fost înregistrată.',
  ],
};

function findContactByNumber(phoneNumber: string): Contact | undefined {
  const normalized = phoneNumber.replace(/[\s\-().]/g, '');
  return contacts.find(
    (c) => c.phoneNumber.replace(/[\s\-().]/g, '') === normalized
  );
}

function scheduleAutoReply(thread: ConversationThread) {
  if (thread.isDisconnected || isDisconnectedNumber(thread.phoneNumber)) {
    return;
  }

  setTimeout(() => {
    broadcastEvent('typing', { threadId: thread.id, isTyping: true });
  }, 650);

  const delay = 1900 + Math.floor(Math.random() * 900);
  setTimeout(() => {
    broadcastEvent('typing', { threadId: thread.id, isTyping: false });
    const options = autoReplyPool[thread.phoneNumber] || [
      'Am primit mesajul tău, îți răspund în câteva momente.',
      'Confirm primirea mesajului!',
    ];
    const replyBody = options[Math.floor(Math.random() * options.length)];
    const timestamp = new Date().toISOString();
    const reply: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      threadId: thread.id,
      senderNumber: thread.phoneNumber,
      recipientNumber: ownerIdentity.phoneNumber,
      body: replyBody,
      direction: 'received',
      timestamp,
      status: 'delivered',
      channel: thread.channel,
    };

    messages.push(reply);
    thread.lastMessagePreview = reply.body;
    thread.lastMessageAt = timestamp;
    thread.unreadCount += 1;

    broadcastEvent('message', { message: reply, thread });
  }, delay);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/state', (_req, res) => {
    res.json({
      identity: ownerIdentity,
      contacts,
      threads: [...threads].sort(
        (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
      ),
      messages,
      callRecords,
    });
  });

  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 25_000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  app.post('/api/messages', (req, res) => {
    const recipientNumber = String(req.body?.recipientNumber || '').trim();
    const body = String(req.body?.body || '').trim();

    if (!recipientNumber || !body) {
      return res.status(400).json({ error: 'Destinatarul și mesajul sunt obligatorii.' });
    }

    // Hard server-side isolation: 7000 and 7001 are disconnected from messaging
    // and never route, store, or broadcast anywhere.
    if (isDisconnectedNumber(recipientNumber)) {
      return res.status(422).json({
        dropped: true,
        disconnected: true,
        message: 'Număr neconectat la mesagerie. Mesajul nu a fost trimis nicăieri.',
      });
    }

    const threadId = createThreadIdFromNumber(recipientNumber);
    let thread = threads.find((t) => t.id === threadId);
    const contact = findContactByNumber(recipientNumber);
    const timestamp = new Date().toISOString();

    if (!thread) {
      thread = {
        id: threadId,
        contactId: contact?.id,
        title: contact?.name || recipientNumber,
        phoneNumber: contact?.phoneNumber || recipientNumber,
        isDisconnected: false,
        unreadCount: 0,
        lastMessagePreview: body,
        lastMessageAt: timestamp,
        channel: 'sms',
      };
      threads.unshift(thread);
    } else {
      thread.lastMessagePreview = body;
      thread.lastMessageAt = timestamp;
    }

    const msg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      threadId: thread.id,
      senderNumber: ownerIdentity.phoneNumber,
      recipientNumber: thread.phoneNumber,
      body,
      direction: 'sent',
      timestamp,
      status: 'delivered',
      channel: thread.channel,
    };

    messages.push(msg);
    broadcastEvent('message', { message: msg, thread });
    scheduleAutoReply(thread);

    return res.status(201).json({ message: msg, thread });
  });

  app.post('/api/incoming', (req, res) => {
    const senderNumber = String(req.body?.senderNumber || '').trim();
    const senderName = String(req.body?.senderName || '').trim();
    const body = String(req.body?.body || '').trim();

    if (!senderNumber || !body) {
      return res.status(400).json({ error: 'Numărul expeditorului și textul sunt obligatorii.' });
    }

    if (isDisconnectedNumber(senderNumber)) {
      return res.status(422).json({
        dropped: true,
        disconnected: true,
        message: 'Numerele 7000 și 7001 nu sunt conectate la mesagerie.',
      });
    }

    const threadId = createThreadIdFromNumber(senderNumber);
    let thread = threads.find((t) => t.id === threadId);
    const contact = findContactByNumber(senderNumber);
    const timestamp = new Date().toISOString();

    if (!thread) {
      thread = {
        id: threadId,
        contactId: contact?.id,
        title: senderName || contact?.name || senderNumber,
        phoneNumber: contact?.phoneNumber || senderNumber,
        isDisconnected: false,
        unreadCount: 1,
        lastMessagePreview: body,
        lastMessageAt: timestamp,
        channel: 'sms',
      };
      threads.unshift(thread);
    } else {
      thread.lastMessagePreview = body;
      thread.lastMessageAt = timestamp;
      thread.unreadCount += 1;
    }

    const msg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      threadId: thread.id,
      senderNumber: thread.phoneNumber,
      recipientNumber: ownerIdentity.phoneNumber,
      body,
      direction: 'received',
      timestamp,
      status: 'delivered',
      channel: thread.channel,
    };

    messages.push(msg);
    broadcastEvent('message', { message: msg, thread });

    return res.status(201).json({ message: msg, thread });
  });

  app.post('/api/threads/:threadId/read', (req, res) => {
    const thread = threads.find((t) => t.id === req.params.threadId);
    if (thread) {
      thread.unreadCount = 0;
    }
    res.json({ ok: true });
  });

  app.post('/api/messages/:messageId/tapback', (req, res) => {
    const msg = messages.find((m) => m.id === req.params.messageId);
    if (!msg) {
      return res.status(404).json({ error: 'Mesajul nu a fost găsit.' });
    }
    const tapback = req.body?.tapback as ChatMessage['tapback'] | undefined;
    msg.tapback = msg.tapback === tapback ? undefined : tapback;
    broadcastEvent('tapback', { messageId: msg.id, tapback: msg.tapback });
    res.json({ message: msg });
  });

  app.put('/api/contacts/:id', (req, res) => {
    const contact = contacts.find((c) => c.id === req.params.id);
    if (!contact) {
      return res.status(404).json({ error: 'Contactul nu a fost găsit.' });
    }
    if (contact.isDisconnected) {
      return res.status(422).json({ error: 'Canalul neconectat nu poate fi modificat.' });
    }
    const firstName = String(req.body?.firstName || '').trim();
    const lastName = String(req.body?.lastName || '').trim();
    const company = String(req.body?.company || '').trim();
    const phoneNumber = String(req.body?.phoneNumber || '').trim();
    const phoneLabel = String(req.body?.phoneLabel || '').trim();
    const secondaryPhone = String(req.body?.secondaryPhone || '').trim();
    const email = String(req.body?.email || '').trim();
    const pronouns = String(req.body?.pronouns || '').trim();
    const avatarUrl =
      typeof req.body?.avatarUrl === 'string' ? req.body.avatarUrl : undefined;
    const accentColor =
      typeof req.body?.accentColor === 'string' && req.body.accentColor.trim()
        ? req.body.accentColor.trim()
        : undefined;

    if (
      (phoneNumber && isDisconnectedNumber(phoneNumber)) ||
      (secondaryPhone && isDisconnectedNumber(secondaryPhone))
    ) {
      return res.status(422).json({ error: 'Numerele 7000 și 7001 nu sunt conectate.' });
    }

    const fullName = [firstName, lastName].filter(Boolean).join(' ') || contact.name;
    contact.name = fullName;
    contact.initials =
      fullName
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || contact.initials;
    contact.note = company || undefined;
    if (phoneNumber) contact.phoneNumber = phoneNumber;
    contact.phoneLabel = phoneLabel || undefined;
    contact.secondaryPhone = secondaryPhone || undefined;
    contact.email = email || undefined;
    contact.pronouns = pronouns || undefined;
    if (avatarUrl !== undefined) {
      contact.avatarUrl = avatarUrl || undefined;
    }
    if (accentColor) {
      contact.accentColor = accentColor;
    }

    for (const thread of threads) {
      if (thread.contactId === contact.id) {
        thread.title = contact.name;
        thread.phoneNumber = contact.phoneNumber;
      }
    }

    broadcastEvent('contact_updated', { contact });
    return res.json({ contact });
  });

  app.delete('/api/threads/:threadId', (req, res) => {
    const idx = threads.findIndex((t) => t.id === req.params.threadId);
    if (idx >= 0) {
      threads.splice(idx, 1);
    }
    return res.json({ ok: true });
  });

  app.post('/api/calls', (req, res) => {
    const phoneNumber = String(req.body?.phoneNumber || '').trim();
    if (!phoneNumber) {
      return res.status(400).json({ error: 'Numărul este obligatoriu.' });
    }
    const disconnected = isDisconnectedNumber(phoneNumber);
    const contact = findContactByNumber(phoneNumber);
    const record: CallRecord = {
      id: `call-${Date.now()}`,
      contactName: disconnected ? 'Linie neconectată' : contact?.name || phoneNumber,
      phoneNumber: disconnected ? '&' : contact?.phoneNumber || phoneNumber,
      direction: disconnected ? 'failed' : 'outgoing',
      durationLabel: disconnected ? 'Neconectat' : String(req.body?.durationLabel || '00:12'),
      timestamp: new Date().toISOString(),
      isDisconnected: disconnected,
    };
    callRecords.unshift(record);
    broadcastEvent('call', { callRecord: record });
    res.status(201).json({ callRecord: record });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
