/** Public availability contract; no reservation identities belong in this fixture. */
export function slotFixture(slots = ["07:00", "08:00"]) {
  return {
    isOpen: true, reason: slots.length ? "OK" : "FULL_BOOKED", remainingQuota: 4,
    slots,
    slotOptions: Array.from({ length: 34 }, (_, index) => {
      const time = `${String(3 + Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`;
      const available = slots.includes(time);
      const reason = available ? null : index >= 30 ? "INSUFFICIENT_TIME" : index < 4 ? "BLOCKED" : "BOOKED";
      return { time, available, reason };
    }),
  };
}
