import { beforeEach, describe, expect, it } from "vitest";
import {
  DEMO_TICKET,
  findBookingTicketLocal,
  generateTicketCode,
  loadBookingTickets,
  saveBookingTicket,
  updateLocalTicketStatus,
  type BookingTicket,
} from "@/lib/booking/tickets";

describe("booking ticket persistence helpers", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("generates uppercase NCHA-XXXXXX codes", () => {
    const code = generateTicketCode(123456);
    expect(code).toMatch(/^NCHA-\d{6}$/);
  });

  it("saves, finds, and updates ticket status timeline", () => {
    const sample: BookingTicket = {
      ...DEMO_TICKET,
      code: "NCHA-991122",
      status: "PENDING_PAYMENT",
      timeline: [
        {
          status: "PENDING_PAYMENT",
          note: "Initial hold created",
          createdAt: "2026-12-07T00:00:00.000Z",
        },
      ],
    };

    saveBookingTicket(sample);
    expect(loadBookingTickets().length).toBe(1);
    expect(findBookingTicketLocal("ncha-991122")?.customerName).toBe("Salsa Kirana");

    const updated = updateLocalTicketStatus(
      "NCHA-991122",
      "WAITING_VERIFICATION",
      "Payment sent",
    );
    expect(updated?.status).toBe("WAITING_VERIFICATION");
    expect(updated?.timeline.length).toBe(2);
    expect(findBookingTicketLocal("NCHA-842910")?.code).toBe("NCHA-842910");
  });
});
