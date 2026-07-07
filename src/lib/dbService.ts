import { Ticket, Raffle } from '../types';
import { db } from '../firebase';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  getDocs, 
  writeBatch,
  query,
  where,
  getDocFromServer,
  onSnapshot
} from 'firebase/firestore';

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
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Firestore connection on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'raffles', RAFFLE_DOC_ID));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. The client is offline.");
    }
  }
}
testConnection();

const RAFFLE_DOC_ID = 'main_raffle';

// Helper to seed/initialize the raffle in Firestore
export async function initializeRaffle(): Promise<Raffle> {
  const defaultRaffle: Raffle = {
    id: RAFFLE_DOC_ID,
    title: 'Rifa Kit Churrasco',
    subtitle: 'Tudo para o seu churrasco perfeito! 🔥',
    description: 'Participe e concorra a um prêmio fantástico! O ganhador escolhe o PRÊMIO COMPLETO ou um PIX DE R$ 400,00 na conta! Sorteio ao vivo após a venda de todos os números.',
    pricePerTicket: 10.00,
    totalTickets: 100,
    prizeName: 'Prêmio Completo ou PIX de R$ 400,00',
    prizeDescription: '1 Churrasqueira Pequena, 5 Cervejas Heineken Long Neck, 1 Peça de Contra Filé Friboi, 1 Pacote de Pão de Alho Tradicional, 1 Coca-Cola 2L e 1 Saco de Carvão 5kg.',
    imageUrl: '/src/assets/images/premium_barbecue_1783268188549.jpg',
    pixKey: '64073516000149',
    pixReceiverName: 'Thiago Rodrigues',
    pixCity: 'São José dos Campos',
    pixPaymentLink: 'https://nubank.com.br/cobrar/aupe43/6a4ae210-fe24-4aff-a4d8-214e79136e49',
    adminPassword: 'th123'
  };

  try {
    const raffleDocRef = doc(db, 'raffles', RAFFLE_DOC_ID);
    const snap = await getDoc(raffleDocRef);
    if (!snap.exists()) {
      await setDoc(raffleDocRef, defaultRaffle);
      await resetAllTickets(100);
      return defaultRaffle;
    }

    // Check if tickets are seeded, if not, seed them
    const ticketsColRef = collection(db, 'tickets');
    const ticketsSnap = await getDocs(ticketsColRef);
    if (ticketsSnap.empty) {
      await resetAllTickets(100);
    }

    const data = snap.data();
    const finalPassword = (!data?.adminPassword || data.adminPassword === 'admin123') ? 'th123' : data.adminPassword;
    
    if (!data?.adminPassword || data.adminPassword === 'admin123') {
      try {
        await updateDoc(raffleDocRef, { adminPassword: 'th123' });
      } catch (err) {
        console.error("Error auto-migrating password to th123:", err);
      }
    }

    return {
      pixPaymentLink: 'https://nubank.com.br/cobrar/aupe43/6a4ae210-fe24-4aff-a4d8-214e79136e49',
      ...data,
      adminPassword: finalPassword
    } as Raffle;
  } catch (error) {
    console.error("Error initializing raffle in Firestore:", error);
    handleFirestoreError(error, OperationType.GET, `raffles/${RAFFLE_DOC_ID}`);
  }
}

// Function to reset/seed all tickets in Firestore
export async function resetAllTickets(totalCount: number = 100): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (let i = 1; i <= totalCount; i++) {
      const numStr = i.toString().padStart(2, '0');
      const ticketRef = doc(db, 'tickets', numStr);
      const ticketData: Ticket = {
        id: numStr,
        number: numStr,
        status: 'available',
        buyerName: null,
        buyerPhone: null,
        reservedAt: null,
        expiresAt: null,
        confirmedAt: null,
        paymentSubmitted: null,
        paymentSubmittedAt: null
      };
      batch.set(ticketRef, ticketData);
    }
    await batch.commit();
  } catch (error) {
    console.error("Error resetting tickets in Firestore:", error);
    handleFirestoreError(error, OperationType.WRITE, 'tickets');
  }
}

// Fetch all tickets from Firestore and release expired reservations in real-time
export async function getTickets(): Promise<Ticket[]> {
  try {
    const ticketsColRef = collection(db, 'tickets');
    const snap = await getDocs(ticketsColRef);
    const tickets: Ticket[] = [];
    snap.forEach((d) => {
      tickets.push(d.data() as Ticket);
    });

    const now = Date.now();
    const expiredTicketIds: string[] = [];

    const processedTickets = tickets.map((ticket) => {
      if (ticket.status === 'reserved' && !ticket.paymentSubmitted && ticket.expiresAt && ticket.expiresAt < now) {
        expiredTicketIds.push(ticket.id);
        return {
          ...ticket,
          status: 'available' as const,
          buyerName: null,
          buyerPhone: null,
          reservedAt: null,
          expiresAt: null,
          confirmedAt: null,
          paymentSubmitted: null,
          paymentSubmittedAt: null
        };
      }
      return ticket;
    });

    // If there are expired tickets, update them back to available in Firestore in batch
    if (expiredTicketIds.length > 0) {
      const batch = writeBatch(db);
      expiredTicketIds.forEach((id) => {
        const ticketRef = doc(db, 'tickets', id);
        batch.update(ticketRef, {
          status: 'available',
          buyerName: null,
          buyerPhone: null,
          reservedAt: null,
          expiresAt: null,
          confirmedAt: null,
          paymentSubmitted: null,
          paymentSubmittedAt: null
        });
      });
      await batch.commit().catch((e) => console.error("Error batch releasing expired tickets:", e));
    }

    return processedTickets.sort((a, b) => parseInt(a.number) - parseInt(b.number));
  } catch (error) {
    console.error("Error getting tickets from Firestore:", error);
    handleFirestoreError(error, OperationType.LIST, 'tickets');
  }
}

// Securely reserve tickets in Firestore
export async function reserveTickets(
  ticketIds: string[], 
  buyerName: string, 
  buyerPhone: string
): Promise<{ success: boolean; error?: string; expiresAt?: number }> {
  if (ticketIds.length === 0) {
    return { success: false, error: 'Nenhum bilhete selecionado.' };
  }

  const now = Date.now();
  const dbReservationTimeInMs = 10 * 24 * 60 * 60 * 1000; // 10 days in the database to prevent premature expiry
  const dbExpiresAt = now + dbReservationTimeInMs;
  const clientExpiresAt = now + 45 * 60 * 1000; // 45 minutes for visual checkout timer

  try {
    // Check if any selected ticket is already occupied
    const occupiedNumbers: string[] = [];
    for (const id of ticketIds) {
      const ticketRef = doc(db, 'tickets', id);
      const snap = await getDoc(ticketRef);
      if (snap.exists()) {
        const ticket = snap.data() as Ticket;
        const isExpired = ticket.status === 'reserved' && ticket.expiresAt && ticket.expiresAt < now;
        if (ticket.status !== 'available' && !isExpired) {
          occupiedNumbers.push(ticket.number);
        }
      }
    }

    if (occupiedNumbers.length > 0) {
      return { 
        success: false, 
        error: `O(s) bilhete(s) #${occupiedNumbers.join(', #')} já foi(ram) reservado(s) por outra pessoa. Por favor, escolha outros números.` 
      };
    }

    // Reserve all selected tickets in a batch
    const batch = writeBatch(db);
    for (const id of ticketIds) {
      const ticketRef = doc(db, 'tickets', id);
      batch.update(ticketRef, {
        status: 'reserved',
        buyerName,
        buyerPhone,
        reservedAt: now,
        expiresAt: dbExpiresAt,
        confirmedAt: null,
        paymentSubmitted: null,
        paymentSubmittedAt: null
      });
    }
    await batch.commit();
    return { success: true, expiresAt: clientExpiresAt };
  } catch (error) {
    console.error("Error reserving tickets in Firestore:", error);
    handleFirestoreError(error, OperationType.WRITE, 'tickets');
  }
}

// Confirm payment for tickets (mark as sold)
export async function confirmPayment(ticketIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    const now = Date.now();
    for (const id of ticketIds) {
      const ticketRef = doc(db, 'tickets', id);
      batch.update(ticketRef, {
        status: 'sold',
        confirmedAt: now,
        expiresAt: null,
        paymentSubmitted: null,
        paymentSubmittedAt: null
      });
    }
    await batch.commit();
  } catch (error) {
    console.error("Error confirming payment in Firestore:", error);
    handleFirestoreError(error, OperationType.WRITE, 'tickets');
  }
}

// Cancel reservation/release tickets back to available
export async function cancelReservation(ticketIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const id of ticketIds) {
      const ticketRef = doc(db, 'tickets', id);
      batch.update(ticketRef, {
        status: 'available',
        buyerName: null,
        buyerPhone: null,
        reservedAt: null,
        expiresAt: null,
        confirmedAt: null,
        paymentSubmitted: null,
        paymentSubmittedAt: null
      });
    }
    await batch.commit();
  } catch (error) {
    console.error("Error releasing tickets in Firestore:", error);
    handleFirestoreError(error, OperationType.WRITE, 'tickets');
  }
}

// Mark tickets as payment submitted (client claimed payment)
export async function submitPaymentNotification(ticketIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    const now = Date.now();
    for (const id of ticketIds) {
      const ticketRef = doc(db, 'tickets', id);
      batch.update(ticketRef, {
        paymentSubmitted: true,
        paymentSubmittedAt: now
      });
    }
    await batch.commit();
  } catch (error) {
    console.error("Error submitting payment notification in Firestore:", error);
    handleFirestoreError(error, OperationType.WRITE, 'tickets');
  }
}

// Update raffle configuration in Firestore
export async function updateRaffleConfig(config: Partial<Raffle>): Promise<void> {
  try {
    const raffleDocRef = doc(db, 'raffles', RAFFLE_DOC_ID);
    await updateDoc(raffleDocRef, config);
  } catch (error) {
    console.error("Error updating raffle config in Firestore:", error);
    handleFirestoreError(error, OperationType.UPDATE, `raffles/${RAFFLE_DOC_ID}`);
  }
}

// Real-time listener subscription for tickets
export function subscribeToTickets(callback: (tickets: Ticket[]) => void): () => void {
  const ticketsColRef = collection(db, 'tickets');
  return onSnapshot(ticketsColRef, (snapshot) => {
    const ticketsList: Ticket[] = [];
    snapshot.forEach((doc) => {
      ticketsList.push(doc.data() as Ticket);
    });

    const now = Date.now();
    const expiredTicketIds: string[] = [];

    const processedTickets = ticketsList.map((ticket) => {
      if (ticket.status === 'reserved' && !ticket.paymentSubmitted && ticket.expiresAt && ticket.expiresAt < now) {
        expiredTicketIds.push(ticket.id);
        return {
          ...ticket,
          status: 'available' as const,
          buyerName: null,
          buyerPhone: null,
          reservedAt: null,
          expiresAt: null,
          confirmedAt: null,
          paymentSubmitted: null,
          paymentSubmittedAt: null
        };
      }
      return ticket;
    });

    // Asynchronously release expired tickets in Firestore if found
    if (expiredTicketIds.length > 0) {
      const batch = writeBatch(db);
      expiredTicketIds.forEach((id) => {
        const ticketRef = doc(db, 'tickets', id);
        batch.update(ticketRef, {
          status: 'available',
          buyerName: null,
          buyerPhone: null,
          reservedAt: null,
          expiresAt: null,
          confirmedAt: null,
          paymentSubmitted: null,
          paymentSubmittedAt: null
        });
      });
      batch.commit().catch((err) => {
        console.error("Error committing expired releases in real-time listener:", err);
      });
    }

    // Sort and return
    callback(processedTickets.sort((a, b) => parseInt(a.number) - parseInt(b.number)));
  }, (error) => {
    console.error("Error in subscribeToTickets listener:", error);
  });
}
