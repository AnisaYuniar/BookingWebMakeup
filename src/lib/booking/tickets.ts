import { BOOKING_SLOT_MINUTES } from "@/lib/cart/cart-logic";

export type BookingStatus =
  | "PENDING_PAYMENT"
  | "WAITING_VERIFICATION"
  | "PAYMENT_REJECTED"
  | "VERIFIED_PAID"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";

export type TicketLineItem = {
  packageId: string;
  name: string;
  quantity: number;
  unitPriceIdr: number;
  unitDurationMinutes: number;
};

export type TicketTimelineEntry = {
  status: BookingStatus;
  note: string;
  createdAt: string;
};

export type BookingTicket = {
  code: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceLocation: "STUDIO" | "HOME_SERVICE";
  serviceAddress?: string;
  eventDate: string;
  startTime: string;
  totalDurationMinutes: number;
  totalAmountIdr: number;
  paymentMethodCode: string;
  paymentScheme?: "DP_50" | "FULL";
  payableNowIdr?: number;
  skinNotes?: string;
  status: BookingStatus;
  persistence: "database" | "local";
  items: TicketLineItem[];
  timeline: TicketTimelineEntry[];
  createdAt: string;
  expiresAt?: string;
};

export const BOOKINGS_STORAGE_KEY = "nicha-bookings";

export const DEMO_TICKET: BookingTicket = {
  code: "NCHA-842910",
  customerName: "Salsa Kirana",
  customerEmail: "salsa.kirana@example.com",
  customerPhone: "085880001993",
  serviceLocation: "STUDIO",
  eventDate: "2026-12-20",
  startTime: "07:00",
  totalDurationMinutes: BOOKING_SLOT_MINUTES,
  totalAmountIdr: 425000,
  paymentMethodCode: "BCA_VA",
  skinNotes: "Kulit kombinasi, butuh tahan hingga sore.",
  status: "WAITING_VERIFICATION",
  persistence: "local",
  items: [
    {
      packageId: "pkg-graduation",
      name: "Graduation",
      quantity: 1,
      unitPriceIdr: 275000,
      unitDurationMinutes: BOOKING_SLOT_MINUTES,
    },
    {
      packageId: "pkg-addon-hairdo",
      name: "Hairdo start from",
      quantity: 1,
      unitPriceIdr: 150000,
      unitDurationMinutes: BOOKING_SLOT_MINUTES,
    },
  ],
  timeline: [
    {
      status: "PENDING_PAYMENT",
      note: "Jadwal sesi dibuat dan menunggu transfer.",
      createdAt: "2026-12-07T08:00:00.000Z",
    },
    {
      status: "WAITING_VERIFICATION",
      note: "Konfirmasi transfer tercatat, menunggu pengecekan admin.",
      createdAt: "2026-12-07T08:15:00.000Z",
    },
  ],
  createdAt: "2026-12-07T08:00:00.000Z",
};

export function generateTicketCode(seed = Math.floor(100000 + Math.random() * 900000)): string {
  const numeric = Math.abs(Math.floor(seed)) % 900000 + 100000;
  return `NCHA-${numeric}`;
}

export function loadBookingTickets(): BookingTicket[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BookingTicket[]) : [];
  } catch {
    return [];
  }
}

export function saveBookingTicket(ticket: BookingTicket): BookingTicket[] {
  const existing = loadBookingTickets().filter((entry) => entry.code !== ticket.code);
  const next = [ticket, ...existing];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function findBookingTicketLocal(code: string): BookingTicket | null {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;

  const stored = loadBookingTickets().find(
    (entry) => entry.code.toUpperCase() === normalized,
  );
  if (stored) return stored;

  if (DEMO_TICKET.code === normalized) {
    return DEMO_TICKET;
  }
  return null;
}

export function updateLocalTicketStatus(
  code: string,
  status: BookingStatus,
  note: string,
): BookingTicket | null {
  const target = findBookingTicketLocal(code);
  if (!target) return null;

  const updated: BookingTicket = {
    ...target,
    status,
    timeline: [
      ...target.timeline,
      {
        status,
        note,
        createdAt: new Date().toISOString(),
      },
    ],
  };

  saveBookingTicket(updated);
  return updated;
}
