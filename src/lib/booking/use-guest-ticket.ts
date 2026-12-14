"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BookingTicket } from "./tickets";

export type PublicTicketSummary = { code: string; status: string };
type TicketState = {
  code: string; token: string | null; ticket: BookingTicket | null;
  summary: PublicTicketSummary | null; loading: boolean;
  error: "not-found" | "unavailable" | null; checkedAt: number | null;
};
const empty = (code: string): TicketState => ({ code, token: null, ticket: null, summary: null, loading: true, error: null, checkedAt: null });
const tokenKey = (code: string) => `nicha-token-${code}`;

/** Reuse the existing secret-link channel when session storage is unavailable. */
export function guestTicketHref(href: string, code: string, token: string | null) {
  if (!token) return href;
  try { if (window.sessionStorage.getItem(tokenKey(code)) === token) return href; } catch { /* Carry access to the next page. */ }
  return `${href}?token=${encodeURIComponent(token)}`;
}

function readAccess(code: string) {
  const url = new URL(window.location.href);
  const supplied = url.searchParams.get("token");
  if (url.searchParams.has("token")) {
    url.searchParams.delete("token");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }
  try {
    if (supplied) window.sessionStorage.setItem(tokenKey(code), supplied);
    return supplied || window.sessionStorage.getItem(tokenKey(code));
  } catch { return supplied; }
}

/** Shared transport only: tracking and payment own their separate presentation. */
export function useGuestTicket(code: string) {
  const access = useRef(new Map<string, string>());
  const [state, setState] = useState<TicketState>(() => empty(code));
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let token = readAccess(code) ?? access.current.get(code) ?? null;
    if (token) access.current.set(code, token);
    const commit = (patch: Partial<TicketState>) => {
      if (!controller.signal.aborted) setState(previous => ({ ...(previous.code === code ? previous : empty(code)), ...patch, code }));
    };
    const options: RequestInit = { cache: "no-store", signal: controller.signal };
    async function load() {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      commit({ loading: true, error: null });
      try {
        if (token) {
          const response = await fetch("/api/bookings/track", {
            ...options, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, token }),
          });
          const result = await response.json() as { ticket?: BookingTicket };
          if (controller.signal.aborted) return;
          if (response.ok && result.ticket?.code.toUpperCase() === code.toUpperCase()) {
            commit({ ticket: result.ticket, summary: null, token, checkedAt: Date.now() });
            return;
          }
          if (response.status !== 403) {
            commit({ error: response.status === 404 ? "not-found" : "unavailable", ticket: null, summary: null });
            return;
          }
          try { window.sessionStorage.removeItem(tokenKey(code)); } catch { /* Storage may be disabled. */ }
          access.current.delete(code);
          token = null;
          commit({ token: null, ticket: null, summary: null });
        }
        const response = await fetch(`/api/bookings/track?code=${encodeURIComponent(code)}`, options);
        const result = await response.json() as { summary?: PublicTicketSummary };
        if (controller.signal.aborted) return;
        if (!response.ok || !result.summary || result.summary.code.toUpperCase() !== code.toUpperCase()) {
          commit({ error: response.status === 404 ? "not-found" : "unavailable", summary: null, ticket: null });
          return;
        }
        // Public responses never enter the UI as a private BookingTicket.
        commit({ summary: { code: result.summary.code, status: result.summary.status }, ticket: null, token: null, checkedAt: Date.now() });
      } catch {
        if (!controller.signal.aborted) commit({ error: "unavailable", ticket: null, summary: null });
      } finally { commit({ loading: false }); }
    }
    void load();
    return () => controller.abort();
  }, [code, revision]);

  return { ...(state.code === code ? state : empty(code)), refresh };
}
