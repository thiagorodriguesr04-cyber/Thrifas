export interface Ticket {
  id: string; // The ticket number (e.g., "00", "42")
  number: string;
  status: 'available' | 'reserved' | 'sold';
  buyerName: string | null;
  buyerPhone: string | null;
  reservedAt: number | null; // Milliseconds timestamp
  expiresAt: number | null; // Milliseconds timestamp
  confirmedAt: number | null; // Milliseconds timestamp
  paymentSubmitted?: boolean | null;
  paymentSubmittedAt?: number | null;
}

export interface Raffle {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  pricePerTicket: number;
  totalTickets: number;
  prizeName: string;
  prizeDescription: string;
  imageUrl: string;
  pixKey: string;
  pixReceiverName: string;
  pixCity: string;
  pixPaymentLink: string;
  adminPassword?: string;
}
