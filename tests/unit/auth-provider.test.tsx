import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "@/lib/auth/auth-context";

const state = vi.hoisted(() => ({ pathname: "/login", user: null as null | { id: string; email: string; app_metadata: object }, unsubscribe: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => state.pathname }));
vi.mock("@/utils/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: async () => ({ data: { user: state.user } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: state.unsubscribe } } }),
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { name: "Local Tester", role: "CLIENT" } }) }) }) }),
  }),
}));

function AccountLink() {
  const { accountHref, displayName } = useAuth();
  return <a href={accountHref}>{displayName ?? "Login"}</a>;
}

it("reads cookies again after server login and after the session ends", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:9999");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-key");
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
  const container = document.createElement("div");
  const root = createRoot(container);
  const render = () => act(async () => {
    root.render(<AuthProvider><AccountLink /></AuthProvider>);
  });
  try {
    await render();
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/login");
    state.user = { id: "client", email: "local@example.test", app_metadata: {} };
    state.pathname = "/dashboard";
    await render();
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/dashboard");
    state.pathname = "/";
    await render();
    expect(container.textContent).toBe("Local");
    state.user = null;
    state.pathname = "/login";
    await render();
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/login");
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllEnvs();
  }
});
