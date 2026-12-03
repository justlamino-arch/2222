import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type User } from 'firebase/auth';
import {
  BellOff,
  ChevronRight,
  MessageCircle,
  Mic,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  Pin,
  Search,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  type CallRecord,
  type ChatMessage,
  type Contact,
  type ConversationThread,
  INVISIBLE_SENTINEL_SYMBOL,
  type PhoneIdentity,
  buildElectronicTicketReply,
  createThreadIdFromNumber,
  formatTicketTextFromDates,
  getTicketChannel,
  getTicketChannelForBoardNumber,
  isDisconnectedNumber,
  resolveMessagingAddress,
} from './shared/messaging.ts';
import {
  saveTicketToFirestore,
  signInWithGoogle,
  signOutGoogle,
  subscribeToAuthState,
  subscribeToUserTickets,
} from './lib/firebase.ts';
import { Avatar } from './components/Avatar.tsx';
import { CallOverlay } from './components/CallOverlay.tsx';
import { ChatThreadView } from './components/ChatThreadView.tsx';
import { ContactSheetModal } from './components/ContactSheetModal.tsx';
import { DisconnectedNumberMask } from './components/DisconnectedNumberMask.tsx';
import {
  EditMenuPopover,
  type EditPopoverAction,
  ProfileSetupModal,
  RecentlyDeletedModal,
} from './components/EditMenuPopover.tsx';
import { NewMessageView } from './components/NewMessageView.tsx';
import { PhoneKeypadView } from './components/PhoneKeypadView.tsx';
import { ThreadContextModal } from './components/ThreadContextModal.tsx';
import {
  playDisconnectedSound,
  playReceivedSound,
  playSentSound,
} from './utils/sound.ts';

type AppTab = 'messages' | 'recents' | 'keypad' | 'contacts';

interface IncomingBanner {
  id: string;
  threadId: string;
  senderName: string;
  body: string;
  avatarUrl?: string;
  initials: string;
  accentColor: string;
}

interface ActiveCallState {
  targetName: string;
  targetNumber: string;
  contact?: Contact;
  isDisconnected: boolean;
}

export default function App() {
  // Default to OLED Dark Mode matching the provided iOS screenshots
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState<AppTab>('messages');
  const [editMode, setEditMode] = useState<'none' | 'select' | 'pin'>('none');
  const [showEditMenu, setShowEditMenu] = useState(false);
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const [showRecentlyDeleted, setShowRecentlyDeleted] = useState(false);
  const [deletedThreads, setDeletedThreads] = useState<ConversationThread[]>([]);
  const [identity, setIdentity] = useState<PhoneIdentity>({
    ownerName: 'Telefonul Meu',
    phoneNumber: '+40 721 000 100',
  });
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [threads, setThreads] = useState<ConversationThread[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [callRecords, setCallRecords] = useState<CallRecord[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [composingNew, setComposingNew] = useState(false);
  const [newRecipientPrefill, setNewRecipientPrefill] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typingThreads, setTypingThreads] = useState<Record<string, boolean>>({});
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [contextThreadId, setContextThreadId] = useState<string | null>(null);
  const [mutedThreadIds, setMutedThreadIds] = useState<Record<string, boolean>>({});
  const [banner, setBanner] = useState<IncomingBanner | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [isVoiceSearching, setIsVoiceSearching] = useState(false);
  const [voiceSearchHint, setVoiceSearchHint] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncedTicketNumbersRef = useRef<Set<string>>(new Set());
  const speechRecRef = useRef<{ stop: () => void } | null>(null);

  const selectedThreadRef = useRef<string | null>(null);
  selectedThreadRef.current = selectedThreadId;

  const contactsRef = useRef<Contact[]>([]);
  contactsRef.current = contacts;

  const mutedThreadsRef = useRef<Record<string, boolean>>({});
  mutedThreadsRef.current = mutedThreadIds;

  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);

  const bannerTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const showNotificationBanner = useCallback(
    (incomingMsg: ChatMessage, incomingThread: ConversationThread) => {
      const matchedContact = contactsRef.current.find(
        (c) =>
          c.id === incomingThread.contactId ||
          c.phoneNumber === incomingThread.phoneNumber
      );

      setBanner({
        id: incomingMsg.id,
        threadId: incomingThread.id,
        senderName: incomingThread.title,
        body: incomingMsg.body,
        avatarUrl: matchedContact?.avatarUrl,
        initials:
          matchedContact?.initials ||
          incomingThread.title.slice(0, 2).toUpperCase(),
        accentColor: matchedContact?.accentColor || '#636366',
      });

      if (bannerTimeoutRef.current) {
        window.clearTimeout(bannerTimeoutRef.current);
      }
      bannerTimeoutRef.current = window.setTimeout(() => {
        setBanner(null);
      }, 4500);
    },
    []
  );

  const loadInitialState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) return;
      const data = await res.json();
      const loadedMessages = (data.messages || []) as ChatMessage[];
      for (const m of loadedMessages) {
        const lines = m.body.split('\n');
        if (lines[0] === 'Bilet electronic nr.' && lines[1]) {
          syncedTicketNumbersRef.current.add(lines[1].trim());
        }
      }
      setIdentity(data.identity);
      setContacts(data.contacts);
      setThreads(data.threads);
      setMessages(loadedMessages);
      setCallRecords(data.callRecords);
      if (window.innerWidth >= 1024 && data.threads.length > 0) {
        setSelectedThreadId(data.threads[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    return subscribeToAuthState((user) => {
      setFirebaseUser(user);
      if (user) {
        setAuthError(null);
      }
    });
  }, []);

  const handleConnectGoogle = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Conectarea cu Google a eșuat.';
      setAuthError(
        msg.includes('popup-closed-by-user')
          ? 'Conectarea a fost anulată.'
          : msg
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOutGoogle = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signOutGoogle();
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Deconectarea a eșuat.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    if (loading || !firebaseUser?.uid) return;

    const uid = firebaseUser.uid;
    const ownerPhone = identity.phoneNumber;

    return subscribeToUserTickets(
      uid,
      (tickets, isInitialSnapshot) => {
        const freshTickets = tickets.filter(
          (t) => !syncedTicketNumbersRef.current.has(t.ticketNumber)
        );
        if (freshTickets.length === 0) return;

        const appendedMessages: ChatMessage[] = [];
        const threadUpdates = new Map<
          string,
          {
            channel: '7000' | '7001';
            preview: string;
            at: string;
            unreadIncrement: number;
            bannerMsg: ChatMessage;
          }
        >();

        for (const t of freshTickets) {
          syncedTicketNumbersRef.current.add(t.ticketNumber);
          const channel = getTicketChannelForBoardNumber(t.boardNumber);
          const threadId = createThreadIdFromNumber(channel);
          const formatted = formatTicketTextFromDates({
            ticketNumber: t.ticketNumber,
            boardNumber: t.boardNumber,
            priceMdl: t.priceMdl,
            createdAtMs: t.createdAtMs,
            expiresAtMs: t.expiresAtMs,
          });

          const procIso = new Date(t.createdAtMs).toISOString();
          const ticketIso = new Date(t.createdAtMs + 1000).toISOString();
          const preview = `Bilet electronic nr. ${t.ticketNumber} · Numar de bord ${t.boardNumber}`;

          if (t.source === 'sms') {
            appendedMessages.push({
              id: `fs-sent-${t.id}`,
              threadId,
              senderNumber: ownerPhone,
              recipientNumber: channel,
              body: t.boardNumber,
              direction: 'sent',
              timestamp: procIso,
              status: 'delivered',
              channel: 'sms',
            });
          }

          appendedMessages.push({
            id: `fs-proc-${t.id}`,
            threadId,
            senderNumber: channel,
            recipientNumber: ownerPhone,
            body: 'Solicitarea este in curs de procesare.',
            direction: 'received',
            timestamp: procIso,
            status: 'read',
            channel: 'sms',
          });

          const ticketMsg: ChatMessage = {
            id: `fs-ticket-${t.id}`,
            threadId,
            senderNumber: channel,
            recipientNumber: ownerPhone,
            body: formatted.ticketText,
            direction: 'received',
            timestamp: ticketIso,
            status: 'read',
            channel: 'sms',
          };
          appendedMessages.push(ticketMsg);

          const isUnseenLive =
            !isInitialSnapshot && selectedThreadRef.current !== threadId;
          const prevUpdate = threadUpdates.get(threadId);
          threadUpdates.set(threadId, {
            channel,
            preview,
            at: ticketIso,
            unreadIncrement:
              (prevUpdate?.unreadIncrement || 0) + (isUnseenLive ? 1 : 0),
            bannerMsg: ticketMsg,
          });
        }

        setMessages((prev) => {
          const filtered = appendedMessages.filter(
            (m) => !prev.some((existing) => existing.id === m.id)
          );
          if (filtered.length === 0) return prev;
          return [...prev, ...filtered];
        });

        setThreads((prev) => {
          let next = [...prev];
          for (const [threadId, info] of threadUpdates.entries()) {
            const existingIdx = next.findIndex((t) => t.id === threadId);
            if (existingIdx >= 0) {
              const curr = next[existingIdx];
              const isNewer =
                new Date(info.at).getTime() >=
                new Date(curr.lastMessageAt).getTime();
              next[existingIdx] = {
                ...curr,
                title: info.channel,
                phoneNumber: info.channel,
                isDisconnected: false,
                unreadCount: curr.unreadCount + info.unreadIncrement,
                lastMessagePreview: isNewer
                  ? info.preview
                  : curr.lastMessagePreview,
                lastMessageAt: isNewer ? info.at : curr.lastMessageAt,
                channel: 'sms',
              };
            } else {
              next.unshift({
                id: threadId,
                contactId: `contact-${info.channel}`,
                title: info.channel,
                phoneNumber: info.channel,
                isDisconnected: false,
                unreadCount: info.unreadIncrement,
                lastMessagePreview: info.preview,
                lastMessageAt: info.at,
                channel: 'sms',
              });
            }
          }
          return next.sort(
            (a, b) =>
              new Date(b.lastMessageAt).getTime() -
              new Date(a.lastMessageAt).getTime()
          );
        });

        if (!isInitialSnapshot) {
          for (const [threadId, info] of threadUpdates.entries()) {
            const isMuted = Boolean(mutedThreadsRef.current[threadId]);
            if (!isMuted) {
              playReceivedSound();
            }
            if (selectedThreadRef.current !== threadId && !isMuted) {
              showNotificationBanner(info.bannerMsg, {
                id: threadId,
                contactId: `contact-${info.channel}`,
                title: info.channel,
                phoneNumber: info.channel,
                isDisconnected: false,
                unreadCount: 1,
                lastMessagePreview: info.preview,
                lastMessageAt: info.at,
                channel: 'sms',
              });
            }
          }
        }
      },
      (errMessage) => {
        setAuthError(errMessage);
      }
    );
  }, [loading, firebaseUser?.uid, identity.phoneNumber, showNotificationBanner]);

  useEffect(() => {
    loadInitialState();

    const stream = new EventSource('/api/stream');

    stream.addEventListener('message', (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as {
        message: ChatMessage;
        thread: ConversationThread;
      };

      setMessages((prev) => {
        if (prev.some((m) => m.id === payload.message.id)) return prev;
        return [...prev, payload.message];
      });

      setThreads((prev) => {
        const exists = prev.some((t) => t.id === payload.thread.id);
        const updated = exists
          ? prev.map((t) =>
              t.id === payload.thread.id
                ? {
                    ...payload.thread,
                    unreadCount:
                      selectedThreadRef.current === payload.thread.id
                        ? 0
                        : payload.thread.unreadCount,
                  }
                : t
            )
          : [payload.thread, ...prev];

        return [...updated].sort(
          (a, b) =>
            new Date(b.lastMessageAt).getTime() -
            new Date(a.lastMessageAt).getTime()
        );
      });

      if (payload.message.direction === 'received') {
        const isMuted = Boolean(mutedThreadsRef.current[payload.thread.id]);
        if (!isMuted) {
          playReceivedSound();
        }
        if (selectedThreadRef.current !== payload.thread.id) {
          if (!isMuted) {
            showNotificationBanner(payload.message, payload.thread);
          }
        } else {
          fetch(`/api/threads/${payload.thread.id}/read`, { method: 'POST' }).catch(
            () => {}
          );
        }
      }
    });

    stream.addEventListener('typing', (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as {
        threadId: string;
        isTyping: boolean;
      };
      setTypingThreads((prev) => ({
        ...prev,
        [payload.threadId]: payload.isTyping,
      }));
    });

    stream.addEventListener('contact_updated', (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as {
        contact: Contact;
      };
      setContacts((prev) =>
        prev.map((c) => (c.id === payload.contact.id ? payload.contact : c))
      );
      setThreads((prev) =>
        prev.map((t) =>
          t.contactId === payload.contact.id
            ? {
                ...t,
                title: payload.contact.name,
                phoneNumber: payload.contact.phoneNumber,
              }
            : t
        )
      );
    });

    stream.addEventListener('call', (event) => {
      const payload = JSON.parse((event as MessageEvent).data) as {
        callRecord: CallRecord;
      };
      setCallRecords((prev) => {
        if (prev.some((c) => c.id === payload.callRecord.id)) return prev;
        return [payload.callRecord, ...prev];
      });
    });

    return () => {
      stream.close();
    };
  }, [loadInitialState, showNotificationBanner]);

  const handleSelectThread = (threadId: string) => {
    setEditMode('none');
    setComposingNew(false);
    setSelectedThreadId(threadId);
    setActiveTab('messages');

    const targetThread = threads.find((t) => t.id === threadId);
    if (targetThread && !targetThread.isDisconnected && targetThread.unreadCount > 0) {
      setThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t))
      );
      fetch(`/api/threads/${threadId}/read`, { method: 'POST' }).catch(() => {});
    }
  };

  const handleDeleteThread = async (threadId: string) => {
    const target = threads.find((t) => t.id === threadId);
    if (target) {
      setDeletedThreads((prev) =>
        prev.some((d) => d.id === target.id) ? prev : [target, ...prev]
      );
    }
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
    if (selectedThreadId === threadId) {
      setSelectedThreadId(null);
    }
    if (!threadId.startsWith('thread-disconnected-')) {
      await fetch(`/api/threads/${threadId}`, { method: 'DELETE' }).catch(() => {});
    }
  };

  const handleTogglePin = (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, pinned: !t.pinned } : t))
    );
  };

  const handleToggleUnread = (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, unreadCount: t.unreadCount > 0 ? 0 : 1 }
          : t
      )
    );
  };

  const handleToggleMute = (threadId: string) => {
    setMutedThreadIds((prev) => ({
      ...prev,
      [threadId]: !prev[threadId],
    }));
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  };

  const handleRestoreThread = (threadId: string) => {
    const target = deletedThreads.find((t) => t.id === threadId);
    if (!target) return;
    setDeletedThreads((prev) => prev.filter((t) => t.id !== threadId));
    setThreads((prev) => [target, ...prev]);
  };

  const handleEditPopoverAction = (action: EditPopoverAction) => {
    if (action === 'select') {
      setActiveTab('messages');
      setEditMode('select');
    } else if (action === 'pin') {
      setActiveTab('messages');
      setEditMode('pin');
    } else if (action === 'profile') {
      setShowProfileSetup(true);
    } else if (action === 'recently_deleted') {
      setShowRecentlyDeleted(true);
    }
  };

  const handleOpenMessagingForNumber = (rawNumber: string) => {
    const ticketChannel = getTicketChannel(rawNumber);
    if (ticketChannel) {
      const ticketThreadId = createThreadIdFromNumber(ticketChannel);
      setThreads((prev) => {
        if (prev.some((t) => t.id === ticketThreadId)) return prev;
        const localThread: ConversationThread = {
          id: ticketThreadId,
          contactId: `contact-${ticketChannel}`,
          title: ticketChannel,
          phoneNumber: ticketChannel,
          isDisconnected: false,
          unreadCount: 0,
          lastMessagePreview: 'Bilete transport',
          lastMessageAt: new Date().toISOString(),
          channel: 'sms',
        };
        return [localThread, ...prev];
      });
      setComposingNew(false);
      setActiveTab('messages');
      setSelectedThreadId(ticketThreadId);
      return;
    }

    const disconnected = isDisconnectedNumber(rawNumber);
    const resolvedAddress = resolveMessagingAddress(rawNumber);

    if (disconnected) {
      const disconnectedThreadId = createThreadIdFromNumber(rawNumber);
      setThreads((prev) => {
        if (prev.some((t) => t.id === disconnectedThreadId)) return prev;
        const localThread: ConversationThread = {
          id: disconnectedThreadId,
          title: 'Canal neconectat',
          phoneNumber: resolvedAddress,
          isDisconnected: true,
          unreadCount: 0,
          lastMessagePreview: 'Neconectat la mesagerie',
          lastMessageAt: new Date().toISOString(),
          channel: 'unconnected',
        };
        return [localThread, ...prev];
      });
      setComposingNew(false);
      setActiveTab('messages');
      setSelectedThreadId(disconnectedThreadId);
      return;
    }

    const existing = threads.find(
      (t) =>
        t.phoneNumber.replace(/[\s\-().]/g, '') ===
        rawNumber.replace(/[\s\-().]/g, '')
    );

    if (existing) {
      handleSelectThread(existing.id);
    } else {
      setActiveTab('messages');
      setSelectedThreadId(null);
      setNewRecipientPrefill(rawNumber);
      setComposingNew(true);
    }
  };

  const handleSendMessage = async (recipientNumber: string, body: string) => {
    const ticketChannel = getTicketChannel(recipientNumber);
    if (ticketChannel) {
      // Ticket channels (7000 and 7001) operate strictly locally and never transmit externally.
      playSentSound();
      const threadId = createThreadIdFromNumber(ticketChannel);
      const sentTimestamp = new Date().toISOString();
      const sentMsg: ChatMessage = {
        id: `local-ticket-sent-${Date.now()}`,
        threadId,
        senderNumber: identity.phoneNumber,
        recipientNumber: ticketChannel,
        body,
        direction: 'sent',
        timestamp: sentTimestamp,
        status: 'delivered',
        channel: 'sms',
      };

      const upsertThreadState = (preview: string, at: string) => {
        setThreads((prev) => {
          const exists = prev.some((t) => t.id === threadId);
          const next = exists
            ? prev.map((t) =>
                t.id === threadId
                  ? {
                      ...t,
                      title: ticketChannel,
                      phoneNumber: ticketChannel,
                      isDisconnected: false,
                      lastMessagePreview: preview,
                      lastMessageAt: at,
                      channel: 'sms' as const,
                    }
                  : t
              )
            : [
                {
                  id: threadId,
                  contactId: `contact-${ticketChannel}`,
                  title: ticketChannel,
                  phoneNumber: ticketChannel,
                  isDisconnected: false,
                  unreadCount: 0,
                  lastMessagePreview: preview,
                  lastMessageAt: at,
                  channel: 'sms' as const,
                },
                ...prev,
              ];
          return [...next].sort(
            (a, b) =>
              new Date(b.lastMessageAt).getTime() -
              new Date(a.lastMessageAt).getTime()
          );
        });
      };

      upsertThreadState(body, sentTimestamp);
      setMessages((prev) => [...prev, sentMsg]);
      setComposingNew(false);
      setSelectedThreadId(threadId);

      const ticketReply = buildElectronicTicketReply(ticketChannel, body);
      setTypingThreads((prev) => ({ ...prev, [threadId]: true }));

      if (ticketReply.valid && ticketReply.ticketNumber && ticketReply.boardNumber) {
        syncedTicketNumbersRef.current.add(ticketReply.ticketNumber);
        const activeUid = firebaseUser?.uid;

        window.setTimeout(() => {
          const procAt = new Date().toISOString();
          const processingMsg: ChatMessage = {
            id: `local-ticket-proc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            threadId,
            senderNumber: ticketChannel,
            recipientNumber: identity.phoneNumber,
            body: 'Solicitarea este in curs de procesare.',
            direction: 'received',
            timestamp: procAt,
            status: 'read',
            channel: 'sms',
          };
          setMessages((prev) => [...prev, processingMsg]);
          upsertThreadState('Solicitarea este in curs de procesare.', procAt);
          if (!mutedThreadsRef.current[threadId]) {
            playReceivedSound();
          }

          window.setTimeout(() => {
            const ticketAt = new Date().toISOString();
            const ticketPreview = `Bilet electronic nr. ${ticketReply.ticketNumber} · Numar de bord ${ticketReply.boardNumber}`;
            const ticketMsg: ChatMessage = {
              id: `local-ticket-issued-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              threadId,
              senderNumber: ticketChannel,
              recipientNumber: identity.phoneNumber,
              body: ticketReply.ticketText,
              direction: 'received',
              timestamp: ticketAt,
              status: 'read',
              channel: 'sms',
            };
            setTypingThreads((prev) => ({ ...prev, [threadId]: false }));
            setMessages((prev) => [...prev, ticketMsg]);
            upsertThreadState(ticketPreview, ticketAt);
            if (!mutedThreadsRef.current[threadId]) {
              playReceivedSound();
            }

            if (activeUid) {
              void saveTicketToFirestore(activeUid, {
                boardNumber: ticketReply.boardNumber!,
                ticketNumber: ticketReply.ticketNumber!,
                transportType: ticketReply.transportType || 'Troleibuz',
                priceMdl: ticketReply.priceMdl ?? 7,
                city: ticketReply.city || 'Chișinău',
                dateTimeLabel: ticketReply.dateTimeLabel || '',
                validWindowLabel: ticketReply.validWindowLabel || '',
                expiresAtMs: ticketReply.expiresAtMs || Date.now() + 60 * 60_000,
              }).catch((err) => {
                setAuthError(
                  err instanceof Error
                    ? err.message
                    : 'Nu s-a putut salva biletul în Firestore.'
                );
              });
            }
          }, 1250);
        }, 380);
      } else {
        window.setTimeout(() => {
          const errorAt = new Date().toISOString();
          const errorMsg: ChatMessage = {
            id: `local-ticket-err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            threadId,
            senderNumber: ticketChannel,
            recipientNumber: identity.phoneNumber,
            body: ticketReply.ticketText,
            direction: 'received',
            timestamp: errorAt,
            status: 'read',
            channel: 'sms',
          };
          setTypingThreads((prev) => ({ ...prev, [threadId]: false }));
          setMessages((prev) => [...prev, errorMsg]);
          upsertThreadState(ticketReply.ticketText, errorAt);
          if (!mutedThreadsRef.current[threadId]) {
            playReceivedSound();
          }
        }, 550);
      }
      return;
    }

    // Disconnected sentinel numbers resolve to '&' and never transmit anywhere or call the server.
    if (isDisconnectedNumber(recipientNumber)) {
      playDisconnectedSound();
      const threadId = createThreadIdFromNumber(recipientNumber);
      const timestamp = new Date().toISOString();
      const localUnsentMsg: ChatMessage = {
        id: `local-unsent-${Date.now()}`,
        threadId,
        senderNumber: identity.phoneNumber,
        recipientNumber: INVISIBLE_SENTINEL_SYMBOL,
        body,
        direction: 'sent',
        timestamp,
        status: 'not_sent_disconnected',
        channel: 'unconnected',
      };

      setThreads((prev) => {
        const exists = prev.some((t) => t.id === threadId);
        if (exists) {
          return prev.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  lastMessagePreview: 'Netrimis · Canal neconectat',
                  lastMessageAt: timestamp,
                }
              : t
          );
        }
        return [
          {
            id: threadId,
            title: 'Canal neconectat',
            phoneNumber: INVISIBLE_SENTINEL_SYMBOL,
            isDisconnected: true,
            unreadCount: 0,
            lastMessagePreview: 'Netrimis · Canal neconectat',
            lastMessageAt: timestamp,
            channel: 'unconnected',
          },
          ...prev,
        ];
      });

      setMessages((prev) => [...prev, localUnsentMsg]);
      setComposingNew(false);
      setSelectedThreadId(threadId);
      return;
    }

    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipientNumber, body }),
    });

    if (res.ok) {
      playSentSound();
      const data = (await res.json()) as {
        message: ChatMessage;
        thread: ConversationThread;
      };
      setMessages((prev) =>
        prev.some((m) => m.id === data.message.id)
          ? prev
          : [...prev, data.message]
      );
      setThreads((prev) => {
        const exists = prev.some((t) => t.id === data.thread.id);
        const next = exists
          ? prev.map((t) => (t.id === data.thread.id ? data.thread : t))
          : [data.thread, ...prev];
        return [...next].sort(
          (a, b) =>
            new Date(b.lastMessageAt).getTime() -
            new Date(a.lastMessageAt).getTime()
        );
      });
      setComposingNew(false);
      setSelectedThreadId(data.thread.id);
    }
  };

  const handleSaveContact = async (updated: {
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
  }) => {
    const res = await fetch(`/api/contacts/${updated.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    if (res.ok) {
      const data = (await res.json()) as { contact: Contact };
      setContacts((prev) =>
        prev.map((c) => (c.id === data.contact.id ? data.contact : c))
      );
      setThreads((prev) =>
        prev.map((t) =>
          t.contactId === data.contact.id
            ? {
                ...t,
                title: data.contact.name,
                phoneNumber: data.contact.phoneNumber,
              }
            : t
        )
      );
    }
  };

  const handleStartCall = (rawNumber: string) => {
    const disconnected = isDisconnectedNumber(rawNumber);
    const contact = contacts.find(
      (c) =>
        c.phoneNumber.replace(/[\s\-().]/g, '') ===
        rawNumber.replace(/[\s\-().]/g, '')
    );
    setActiveCall({
      targetName: disconnected
        ? 'Linie neconectată'
        : contact?.name || rawNumber,
      targetNumber: disconnected ? INVISIBLE_SENTINEL_SYMBOL : rawNumber,
      contact,
      isDisconnected: disconnected,
    });
  };

  const handleEndCall = async (durationSeconds: number) => {
    if (!activeCall) return;
    const mins = Math.floor(durationSeconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = (durationSeconds % 60).toString().padStart(2, '0');
    const durationLabel = activeCall.isDisconnected
      ? 'Neconectat'
      : durationSeconds > 0
      ? `${mins}:${secs}`
      : 'Anulat';

    const targetNumber = activeCall.targetNumber;
    setActiveCall(null);

    await fetch('/api/calls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phoneNumber: targetNumber,
        durationLabel,
      }),
    }).catch(() => {});
  };

  const totalUnread = useMemo(
    () => threads.reduce((acc, t) => acc + (t.unreadCount || 0), 0),
    [threads]
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? threads
      : threads.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.lastMessagePreview.toLowerCase().includes(q) ||
            (!t.isDisconnected && t.phoneNumber.toLowerCase().includes(q))
        );
    return [...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [threads, searchQuery]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (!c.isDisconnected && c.phoneNumber.toLowerCase().includes(q))
    );
  }, [contacts, searchQuery]);

  const activeThread = threads.find((t) => t.id === selectedThreadId) || null;
  const activeThreadContact = activeThread
    ? contacts.find(
        (c) =>
          c.id === activeThread.contactId ||
          c.phoneNumber === activeThread.phoneNumber
      )
    : undefined;
  const activeThreadMessages = activeThread
    ? messages.filter((m) => m.threadId === activeThread.id)
    : [];

  const selectedContact =
    contacts.find((c) => c.id === selectedContactId) || contacts[0] || null;

  const formatListDate = (iso: string) => {
    const date = new Date(iso);
    const diffHours = (Date.now() - date.getTime()) / 3_600_000;
    if (diffHours < 18) {
      return date.toLocaleTimeString('ro-RO', {
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return date.toLocaleDateString('ro-RO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const isMobileDetailOpen =
    activeTab === 'messages' && (selectedThreadId !== null || composingNew);

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-dvh w-full bg-white dark:bg-[#000000] text-zinc-950 dark:text-white flex flex-col overflow-hidden">
        {/* iOS Top Incoming Message Banner */}
        <AnimatePresence>
          {banner && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: -72, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -64, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              onClick={() => {
                handleSelectThread(banner.threadId);
                setBanner(null);
              }}
              className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-md p-3.5 rounded-3xl bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-xl border border-zinc-200 dark:border-zinc-800 shadow-2xl flex items-center gap-3 text-left"
            >
              <Avatar
                name={banner.senderName}
                initials={banner.initials}
                avatarUrl={banner.avatarUrl}
                accentColor={banner.accentColor}
                silhouette={
                  banner.senderName === '7000' ||
                  banner.senderName === '7001' ||
                  banner.initials === 'OR'
                }
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                    {banner.senderName}
                  </span>
                  <span className="text-[11px] font-medium text-[#0A84FF] whitespace-nowrap shrink-0">
                    acum
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 truncate mt-0.5">
                  {banner.body}
                </p>
              </div>
            </motion.button>
          )}
        </AnimatePresence>

      {/* Main Responsive Shell: Mobile Full-Screen OR Desktop Continuity Split-View */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[380px_1fr] xl:grid-cols-[410px_1fr]">
        {/* Left Navigation & List Column */}
        <aside
          className={`${
            isMobileDetailOpen ? 'hidden lg:flex' : 'flex'
          } flex-col h-full min-h-0 bg-white dark:bg-[#000000] border-r border-zinc-200/80 dark:border-zinc-800/80`}
        >
          {/* Top Utility Bar matching Screenshot 1 (Editați on left, Compose on right) */}
          <header className="relative px-4 pt-2.5 pb-1 shrink-0">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (editMode !== 'none') {
                    setEditMode('none');
                  } else {
                    setShowEditMenu((open) => !open);
                  }
                }}
                className={`min-h-[40px] px-0.5 text-[16px] font-normal text-[#007AFF] dark:text-[#0A84FF] transition-opacity whitespace-nowrap ${
                  showEditMenu ? 'opacity-45' : 'hover:opacity-80'
                }`}
              >
                {editMode !== 'none' ? 'OK' : 'Editați'}
              </button>

              <AnimatePresence>
                {showEditMenu && (
                  <EditMenuPopover
                    onSelectAction={handleEditPopoverAction}
                    onClose={() => setShowEditMenu(false)}
                  />
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('messages');
                  setSelectedThreadId(null);
                  setNewRecipientPrefill('');
                  setComposingNew(true);
                }}
                aria-label="Mesaj nou"
                className="min-h-[40px] min-w-[40px] -mr-1.5 rounded-full flex items-center justify-center text-[#007AFF] dark:text-[#0A84FF] hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                <SquarePen className="w-5 h-5" />
              </button>
            </div>

            {/* Large iOS Header Title */}
            <div className="flex items-baseline justify-between mt-0.5 mb-2">
              <h1 className="text-[32px] leading-tight font-bold tracking-tight text-black dark:text-white">
                {activeTab === 'messages'
                  ? 'Mesaje'
                  : activeTab === 'recents'
                  ? 'Recente'
                  : activeTab === 'keypad'
                  ? 'Tastatură'
                  : 'Contacte'}
              </h1>
            </div>

            {/* iOS Search Bar matching Light & Dark screenshots */}
            {(activeTab === 'messages' || activeTab === 'contacts') && (
              <div className="pb-2.5 border-b border-[#E5E5EA]/70 dark:border-transparent">
                <div className="flex items-center gap-2 px-3 h-9 rounded-xl bg-[#EEEEF0] dark:bg-[#1C1C1E] text-[#8E8E93]">
                  <Search className="w-4 h-4 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setVoiceSearchHint(null);
                    }}
                    placeholder={
                      isVoiceSearching ? 'Ascult… vorbește acum' : 'Căutare'
                    }
                    className="flex-1 bg-transparent text-[15px] text-zinc-950 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-[#8E8E93] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Șterge căutarea"
                      className="w-6 h-6 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isVoiceSearching) {
                        speechRecRef.current?.stop();
                        setIsVoiceSearching(false);
                        return;
                      }
                      const win = window as unknown as {
                        SpeechRecognition?: new () => {
                          lang: string;
                          interimResults: boolean;
                          maxAlternatives: number;
                          onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
                          onerror: (() => void) | null;
                          onend: (() => void) | null;
                          start: () => void;
                          stop: () => void;
                        };
                        webkitSpeechRecognition?: new () => {
                          lang: string;
                          interimResults: boolean;
                          maxAlternatives: number;
                          onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
                          onerror: (() => void) | null;
                          onend: (() => void) | null;
                          start: () => void;
                          stop: () => void;
                        };
                      };
                      const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
                      if (!Rec) {
                        setVoiceSearchHint(
                          'Microfonul vocal nu este suportat în acest browser; scrie în căutare.'
                        );
                        return;
                      }
                      setVoiceSearchHint(null);
                      const rec = new Rec();
                      rec.lang = 'ro-RO';
                      rec.interimResults = true;
                      rec.maxAlternatives = 1;
                      rec.onresult = (event) => {
                        const transcript = event.results?.[0]?.[0]?.transcript || '';
                        if (transcript) setSearchQuery(transcript);
                      };
                      rec.onerror = () => {
                        setIsVoiceSearching(false);
                        setVoiceSearchHint('Nu s-a putut accesa microfonul.');
                      };
                      rec.onend = () => {
                        setIsVoiceSearching(false);
                      };
                      speechRecRef.current = rec;
                      setIsVoiceSearching(true);
                      try {
                        rec.start();
                      } catch {
                        setIsVoiceSearching(false);
                        setVoiceSearchHint('Nu s-a putut porni dictarea vocală.');
                      }
                    }}
                    aria-label={
                      isVoiceSearching ? 'Oprește căutarea vocală' : 'Căutare vocală'
                    }
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                      isVoiceSearching
                        ? 'bg-[#FF453A]/15 text-[#FF453A] animate-pulse'
                        : 'text-zinc-400 dark:text-[#8E8E93] hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    <Mic className="w-4 h-4" />
                  </button>
                </div>
                {voiceSearchHint && (
                  <p className="mt-1 px-1 text-[11px] text-zinc-500 dark:text-[#8E8E93]">
                    {voiceSearchHint}
                  </p>
                )}
              </div>
            )}
          </header>

          {/* Scrollable List */}
          <div className="flex-1 overflow-y-auto pb-4 apple-scroll">
            {activeTab === 'messages' && (
              <div>
                {loading && threads.length === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-500">
                    Se încarcă conversațiile…
                  </div>
                ) : filteredThreads.length === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-500">
                    Nicio conversație găsită
                  </div>
                ) : (
                  filteredThreads.map((thread) => {
                    const contact = contacts.find(
                      (c) =>
                        c.id === thread.contactId ||
                        c.phoneNumber === thread.phoneNumber
                    );
                    const isSelected =
                      selectedThreadId === thread.id && !composingNew;

                    return (
                      <div
                        key={thread.id}
                        className={`relative flex items-center pl-2 pr-4 transition-colors ${
                          isSelected
                            ? 'bg-[#F2F2F7] dark:bg-[#1C1C1E]'
                            : 'hover:bg-zinc-50 dark:hover:bg-[#1C1C1E]/50'
                        }`}
                      >
                        {editMode === 'select' ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteThread(thread.id)}
                            aria-label={`Șterge conversația ${thread.title}`}
                            className="w-8 h-8 rounded-full bg-[#FF453A] text-white flex items-center justify-center shrink-0 mr-2"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : editMode === 'pin' ? (
                          <button
                            type="button"
                            onClick={() => handleTogglePin(thread.id)}
                            aria-label={
                              thread.pinned
                                ? `Anulează fixarea pentru ${thread.title}`
                                : `Fixează ${thread.title}`
                            }
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mr-2 transition-colors ${
                              thread.pinned
                                ? 'bg-[#FF9F0A] text-white'
                                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                            }`}
                          >
                            <Pin className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="w-4 flex items-center justify-center shrink-0">
                            {thread.unreadCount > 0 && (
                              <span
                                aria-label={`${thread.unreadCount} necitite`}
                                className="w-2.5 h-2.5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF]"
                              />
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onPointerDown={(e) => {
                            if (e.button !== 0 && e.pointerType === 'mouse') return;
                            clearLongPress();
                            longPressTriggeredRef.current = false;
                            longPressOriginRef.current = { x: e.clientX, y: e.clientY };
                            longPressTimerRef.current = window.setTimeout(() => {
                              longPressTriggeredRef.current = true;
                              setContextThreadId(thread.id);
                            }, 420);
                          }}
                          onPointerMove={(e) => {
                            if (!longPressOriginRef.current) return;
                            const dx = Math.abs(e.clientX - longPressOriginRef.current.x);
                            const dy = Math.abs(e.clientY - longPressOriginRef.current.y);
                            if (dx > 8 || dy > 8) {
                              clearLongPress();
                            }
                          }}
                          onPointerUp={clearLongPress}
                          onPointerCancel={clearLongPress}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            clearLongPress();
                            setContextThreadId(thread.id);
                          }}
                          onClick={() => {
                            if (longPressTriggeredRef.current) {
                              longPressTriggeredRef.current = false;
                              return;
                            }
                            handleSelectThread(thread.id);
                          }}
                          className="flex-1 min-w-0 flex items-center gap-3 text-left py-2.5 select-none"
                        >
                          <Avatar
                            name={thread.title}
                            initials={
                              contact?.initials ||
                              thread.title.slice(0, 2).toUpperCase()
                            }
                            avatarUrl={contact?.avatarUrl}
                            accentColor={contact?.accentColor}
                            silhouette={
                              !contact?.avatarUrl &&
                              !thread.isDisconnected &&
                              (contact?.initials === 'OR' ||
                                thread.phoneNumber === '7000' ||
                                thread.phoneNumber === '7001')
                            }
                            isDisconnected={thread.isDisconnected}
                            size="lg"
                          />

                          <div className="flex-1 min-w-0 border-b border-[#E5E5EA] dark:border-[#2C2C2E]/75 pb-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold text-black dark:text-white truncate">
                                <span className="truncate">
                                  {thread.isDisconnected
                                    ? 'Canal neconectat'
                                    : thread.title}
                                </span>
                                {thread.pinned && (
                                  <Pin className="w-3.5 h-3.5 text-[#8E8E93] shrink-0" />
                                )}
                                {mutedThreadIds[thread.id] && (
                                  <BellOff className="w-3.5 h-3.5 text-[#8E8E93] shrink-0" />
                                )}
                              </span>

                              <span className="inline-flex items-center gap-1 text-[13px] text-[#8E8E93] tabular-nums whitespace-nowrap shrink-0">
                                <span>{formatListDate(thread.lastMessageAt)}</span>
                                <ChevronRight className="w-4 h-4 text-[#C7C7CC] dark:text-[#48484A]" />
                              </span>
                            </div>

                            <p className="text-[14px] text-[#8E8E93] line-clamp-2 leading-snug mt-0.5 pr-3">
                              {typingThreads[thread.id]
                                ? 'Scrie…'
                                : thread.lastMessagePreview}
                            </p>
                          </div>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'recents' && (
              <div className="divide-y divide-zinc-200/70 dark:divide-[#2C2C2E]/75 px-4">
                {callRecords.map((rec) => {
                  const Icon =
                    rec.direction === 'incoming'
                      ? PhoneIncoming
                      : rec.direction === 'missed' || rec.direction === 'failed'
                      ? PhoneMissed
                      : PhoneOutgoing;

                  return (
                    <div
                      key={rec.id}
                      className="flex items-center justify-between gap-3 py-3 min-h-[60px]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            rec.direction === 'missed' ||
                            rec.direction === 'failed'
                              ? 'text-[#FF453A]'
                              : 'text-zinc-500 dark:text-[#8E8E93]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-[15px] font-semibold truncate ${
                              rec.direction === 'missed' ||
                              rec.direction === 'failed'
                                ? 'text-[#FF453A]'
                                : 'text-zinc-950 dark:text-white'
                            }`}
                          >
                            {rec.contactName}
                          </div>
                          <div className="text-xs text-zinc-500 dark:text-[#8E8E93] truncate">
                            {rec.isDisconnected ? (
                              <DisconnectedNumberMask />
                            ) : (
                              <span className="font-mono-num">
                                {rec.phoneNumber}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <div className="text-right mr-1">
                          <div className="text-xs text-zinc-500 dark:text-[#8E8E93] tabular-nums">
                            {formatListDate(rec.timestamp)}
                          </div>
                          <div className="text-[11px] text-zinc-400 dark:text-[#636366] tabular-nums">
                            {rec.durationLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenMessagingForNumber(rec.phoneNumber)}
                          aria-label={`Mesaj ${rec.contactName}`}
                          className="min-h-[44px] min-w-[40px] rounded-full flex items-center justify-center text-[#0A84FF] hover:bg-zinc-100 dark:hover:bg-[#1C1C1E]"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartCall(rec.phoneNumber)}
                          aria-label={`Apelează ${rec.contactName}`}
                          className="min-h-[44px] min-w-[40px] rounded-full flex items-center justify-center text-[#30D158] hover:bg-zinc-100 dark:hover:bg-[#1C1C1E]"
                        >
                          <Phone className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'keypad' && (
              <div className="lg:hidden h-full">
                <PhoneKeypadView
                  contacts={contacts}
                  onStartCall={handleStartCall}
                  onStartMessage={handleOpenMessagingForNumber}
                />
              </div>
            )}

            {activeTab === 'keypad' && (
              <div className="hidden lg:block px-4 py-4 text-xs text-zinc-500 dark:text-[#8E8E93] leading-relaxed">
                Formează orice număr pe tastatura din dreapta pentru a iniția un apel sau a deschide o conversație. Numerele 7000 și 7001 emit bilete electronice local.
              </div>
            )}

            {activeTab === 'contacts' && (
              <div className="px-2 space-y-0.5">
                {filteredContacts.map((contact) => {
                  const isActive = selectedContact?.id === contact.id;
                  return (
                    <div
                      key={contact.id}
                      onClick={() => setSelectedContactId(contact.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          setSelectedContactId(contact.id);
                        }
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl cursor-pointer transition-colors min-h-[60px] ${
                        isActive
                          ? 'bg-zinc-100 dark:bg-[#1C1C1E]'
                          : 'hover:bg-zinc-50 dark:hover:bg-[#1C1C1E]/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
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
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold text-zinc-950 dark:text-white truncate">
                            {contact.isDisconnected
                              ? 'Canal neconectat'
                              : contact.name}
                          </div>
                          <div className="text-xs text-zinc-500 dark:text-[#8E8E93] truncate">
                            {contact.isDisconnected ? (
                              <DisconnectedNumberMask />
                            ) : (
                              <span className="font-mono-num">
                                {contact.phoneNumber}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingContact(contact);
                          }}
                          className="min-h-[36px] px-2.5 rounded-full text-xs font-medium text-[#0A84FF] hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                        >
                          Editați
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenMessagingForNumber(contact.phoneNumber);
                          }}
                          aria-label={`Trimite mesaj către ${contact.name}`}
                          className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#0A84FF] hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Right Detail Workspace */}
        <main
          className={`${
            isMobileDetailOpen ? 'flex' : 'hidden lg:flex'
          } flex-col h-full min-h-0 bg-white dark:bg-[#000000]`}
        >
          {activeTab === 'keypad' && !composingNew ? (
            <PhoneKeypadView
              contacts={contacts}
              onStartCall={handleStartCall}
              onStartMessage={handleOpenMessagingForNumber}
            />
          ) : composingNew ? (
            <NewMessageView
              contacts={contacts}
              initialRecipient={newRecipientPrefill}
              onCancel={() => setComposingNew(false)}
              onSendNewMessage={handleSendMessage}
            />
          ) : activeThread && (activeTab === 'messages' || !selectedContact) ? (
            <ChatThreadView
              thread={activeThread}
              contact={activeThreadContact}
              messages={activeThreadMessages}
              totalUnread={totalUnread}
              isTyping={Boolean(typingThreads[activeThread.id])}
              firebaseUser={firebaseUser}
              authLoading={authLoading}
              authError={authError}
              onConnectGoogle={handleConnectGoogle}
              onBack={() => setSelectedThreadId(null)}
              onOpenContactSheet={() => {
                if (activeThreadContact) {
                  setEditingContact(activeThreadContact);
                } else {
                  setEditingContact({
                    id: activeThread.id,
                    name: activeThread.title,
                    phoneNumber: activeThread.phoneNumber,
                    initials: activeThread.title.slice(0, 2).toUpperCase(),
                    accentColor: '#636366',
                    isDisconnected: activeThread.isDisconnected,
                  });
                }
              }}
              onSendMessage={handleSendMessage}
              onCall={handleStartCall}
            />
          ) : activeTab === 'contacts' && selectedContact ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="w-full max-w-md text-center space-y-5">
                <div className="flex justify-center">
                  <Avatar
                    name={selectedContact.name}
                    initials={selectedContact.initials}
                    avatarUrl={selectedContact.avatarUrl}
                    accentColor={selectedContact.accentColor}
                    silhouette={
                      !selectedContact.avatarUrl &&
                      !selectedContact.isDisconnected &&
                      (selectedContact.initials === 'OR' ||
                        selectedContact.phoneNumber === '7000' ||
                        selectedContact.phoneNumber === '7001')
                    }
                    isDisconnected={selectedContact.isDisconnected}
                    size="xl"
                  />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                    {selectedContact.isDisconnected
                      ? 'Canal neconectat'
                      : selectedContact.name}
                  </h2>
                  <div className="mt-1 text-sm text-zinc-500 dark:text-[#8E8E93]">
                    {selectedContact.isDisconnected ? (
                      <DisconnectedNumberMask className="justify-center" />
                    ) : (
                      <span className="font-mono-num">
                        {selectedContact.phoneNumber}
                      </span>
                    )}
                  </div>
                </div>

                {selectedContact.isDisconnected && (
                  <p className="text-xs text-zinc-500 dark:text-[#8E8E93] max-w-sm mx-auto leading-relaxed">
                    <span
                      aria-hidden="true"
                      className="opacity-0 select-none inline-block w-0 overflow-hidden"
                    >
                      {INVISIBLE_SENTINEL_SYMBOL}
                    </span>
                    Această linie este deconectată de la rețeaua de mesagerie. Mesajele trimise către acest canal nu ajung nicăieri.
                  </p>
                )}

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenMessagingForNumber(selectedContact.phoneNumber)
                    }
                    className="px-5 h-11 rounded-2xl bg-[#0A84FF] hover:bg-[#0070E0] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Mesaj</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartCall(selectedContact.phoneNumber)}
                    className="px-5 h-11 rounded-2xl bg-[#30D158] hover:bg-[#28B84C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Apelează</span>
                  </button>
                  {!selectedContact.isDisconnected && (
                    <button
                      type="button"
                      onClick={() => setEditingContact(selectedContact)}
                      className="px-4 h-11 rounded-2xl bg-zinc-200 dark:bg-[#2C2C2E] text-zinc-900 dark:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                    >
                      Editați
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-3xl bg-zinc-100 dark:bg-[#1C1C1E] flex items-center justify-center text-[#0A84FF] mb-4">
                <MessageCircle className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                Selectează o conversație
              </h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-[#8E8E93] max-w-xs">
                Alege un mesaj existent din stânga sau deschide tastatura pentru a forma un număr.
              </p>
            </div>
          )}
        </main>
      </div>

      <AnimatePresence>
        {editingContact && (
          <ContactSheetModal
            contact={editingContact}
            darkMode={darkMode}
            onChangeDarkMode={setDarkMode}
            onClose={() => setEditingContact(null)}
            onSave={handleSaveContact}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showProfileSetup && (
          <ProfileSetupModal
            identity={identity}
            darkMode={darkMode}
            onChangeDarkMode={setDarkMode}
            firebaseUser={firebaseUser}
            authLoading={authLoading}
            authError={authError}
            onConnectGoogle={handleConnectGoogle}
            onSignOutGoogle={handleSignOutGoogle}
            onSave={(updated) =>
              setIdentity((prev) => ({
                ...prev,
                ownerName: updated.ownerName,
                avatarUrl: updated.avatarUrl,
                accentColor: updated.accentColor,
              }))
            }
            onClose={() => setShowProfileSetup(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRecentlyDeleted && (
          <RecentlyDeletedModal
            deletedThreads={deletedThreads}
            onRestore={handleRestoreThread}
            onPurgeAll={() => setDeletedThreads([])}
            onClose={() => setShowRecentlyDeleted(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeCall && (
          <CallOverlay
            targetName={activeCall.targetName}
            targetNumber={activeCall.targetNumber}
            contact={activeCall.contact}
            isDisconnected={activeCall.isDisconnected}
            onEndCall={handleEndCall}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {contextThreadId &&
          (() => {
            const ctxThread = threads.find((t) => t.id === contextThreadId);
            if (!ctxThread) return null;
            const ctxMessages = messages.filter((m) => m.threadId === ctxThread.id);
            return (
              <ThreadContextModal
                thread={ctxThread}
                messages={ctxMessages}
                isMuted={Boolean(mutedThreadIds[ctxThread.id])}
                onTogglePin={() => handleTogglePin(ctxThread.id)}
                onToggleUnread={() => handleToggleUnread(ctxThread.id)}
                onToggleMute={() => handleToggleMute(ctxThread.id)}
                onDelete={() => handleDeleteThread(ctxThread.id)}
                onOpenThread={() => handleSelectThread(ctxThread.id)}
                onClose={() => setContextThreadId(null)}
              />
            );
          })()}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
