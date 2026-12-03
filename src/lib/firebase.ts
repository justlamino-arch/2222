import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  type User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  doc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  type SharedTicketRecord,
  type TicketSource,
  type TicketStatus,
  type TicketTransportType,
} from '../shared/messaging.ts';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

function normalizeTicketDoc(
  id: string,
  data: Record<string, unknown>
): SharedTicketRecord | null {
  const boardNumber = typeof data.boardNumber === 'string' ? data.boardNumber.trim() : '';
  const ticketNumber = typeof data.ticketNumber === 'string' ? data.ticketNumber.trim() : '';
  if (!/^\d{4}$/.test(boardNumber) || !/^\d{4,16}$/.test(ticketNumber)) {
    return null;
  }

  const expiresAtMs =
    typeof data.expiresAtMs === 'number' && Number.isFinite(data.expiresAtMs)
      ? data.expiresAtMs
      : Date.now() + 60 * 60_000;

  let createdAtMs: number;
  if (data.createdAt instanceof Timestamp) {
    createdAtMs = data.createdAt.toMillis();
  } else if (
    data.createdAt &&
    typeof (data.createdAt as { toMillis?: () => number }).toMillis === 'function'
  ) {
    createdAtMs = (data.createdAt as { toMillis: () => number }).toMillis();
  } else {
    createdAtMs = expiresAtMs - 60 * 60_000;
  }

  const transportType: TicketTransportType =
    data.transportType === 'Autobuz' || data.transportType === 'Microbuz'
      ? data.transportType
      : 'Troleibuz';

  const status: TicketStatus =
    data.status === 'expired' ? 'expired' : 'active';

  const source: TicketSource = data.source === 'app' ? 'app' : 'sms';

  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    boardNumber,
    ticketNumber,
    city: typeof data.city === 'string' && data.city ? data.city : 'Chișinău',
    transportType,
    priceMdl: typeof data.priceMdl === 'number' ? data.priceMdl : 7,
    status,
    source,
    dateTimeLabel:
      typeof data.dateTimeLabel === 'string' ? data.dateTimeLabel : '',
    validWindowLabel:
      typeof data.validWindowLabel === 'string' ? data.validWindowLabel : '',
    createdAtMs,
    expiresAtMs,
  };
}

export function subscribeToUserTickets(
  uid: string,
  onTickets: (tickets: SharedTicketRecord[], isInitialSnapshot: boolean) => void,
  onError?: (errMessage: string) => void
): () => void {
  const ticketsPath = `users/${uid}/tickets`;
  const q = query(collection(db, 'users', uid, 'tickets'), where('ownerId', '==', uid));
  let initialBatch = true;

  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: SharedTicketRecord[] = [];
      for (const docSnap of snapshot.docs) {
        const record = normalizeTicketDoc(
          docSnap.id,
          docSnap.data() as Record<string, unknown>
        );
        if (record) {
          parsed.push(record);
        }
      }
      parsed.sort((a, b) => a.createdAtMs - b.createdAtMs);
      const wasInitial = initialBatch;
      initialBatch = false;
      onTickets(parsed, wasInitial);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ticketsPath);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped.message : String(wrapped));
      }
    }
  );
}

export async function saveTicketToFirestore(
  uid: string,
  ticket: {
    boardNumber: string;
    ticketNumber: string;
    transportType: TicketTransportType;
    priceMdl: number;
    city: string;
    dateTimeLabel: string;
    validWindowLabel: string;
    expiresAtMs: number;
  }
): Promise<void> {
  const ticketsPath = `users/${uid}/tickets`;
  const boardNumber = ticket.boardNumber.trim().slice(0, 4);
  const ticketNumber = ticket.ticketNumber.trim().slice(0, 16);
  if (!/^[0-9]{4}$/.test(boardNumber) || !/^[0-9]{6,16}$/.test(ticketNumber)) {
    throw new Error('Date invalide pentru biletul electronic.');
  }

  const payload = {
    ownerId: uid.slice(0, 128),
    boardNumber,
    ticketNumber,
    city: (ticket.city || 'Chișinău').slice(0, 64),
    transportType: ticket.transportType,
    priceMdl: 7,
    status: 'active' as const,
    source: 'sms' as const,
    dateTimeLabel: ticket.dateTimeLabel.slice(0, 64),
    validWindowLabel: ticket.validWindowLabel.slice(0, 128),
    createdAt: serverTimestamp(),
    expiresAtMs: ticket.expiresAtMs,
  };

  try {
    await addDoc(collection(db, 'users', uid, 'tickets'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, ticketsPath);
  }
}
