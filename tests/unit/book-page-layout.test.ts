import { beforeEach, expect, it, vi } from "vitest";
import BookPage from "@/app/book/page";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), destination: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ getAuthContext: mocks.auth }));
vi.mock("@/lib/booking/guest-redirect", () => ({ getAccountTicketDestination: mocks.destination }));
vi.mock("@/components/pages/BookShellClient", () => ({ BookShellClient: "booking-form" }));
vi.mock("@/components/booking/BookPanelLayout", () => ({ BookPanelLayout: "account-layout" }));
vi.mock("@/components/booking/GuestCheckoutLayout", () => ({ GuestCheckoutLayout: "guest-layout" }));
vi.mock("@/components/booking/LegacyBookRedirect", () => ({ LegacyBookRedirect: "legacy-redirect" }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.mockResolvedValue(null);
});

const params = Promise.resolve({});

it("uses the guest checkout layout for a guest schedule", async () => {
  const page = await BookPage({ searchParams: params });
  expect(page.type).toBe("guest-layout");
  expect(page.props.children.type).toBe("booking-form");
  expect(page.props.children.props.variant).toBe("guest");
});

it("keeps the panel layout for a client account", async () => {
  mocks.auth.mockResolvedValue({ role: "CLIENT", user: { id: "client-1" } });
  const page = await BookPage({ searchParams: params });
  expect(page.type).toBe("account-layout");
  expect(page.props.children.type).toBe("booking-form");
  expect(page.props.children.props.variant).toBe("account");
});

it("shows a retryable error when session verification fails", async () => {
  mocks.auth.mockRejectedValue(new Error("Auth unavailable"));
  const page = await BookPage({ searchParams: params });
  expect(page.type).toBe("guest-layout");
  expect(page.props.children.props.role).toBe("alert");
  expect(page.props.children.props.children.at(-1).props.href).toBe("/book");
});
