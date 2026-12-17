import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { signInAction, registerAction } from "@/app/actions/auth";
import LoginPage from "@/app/login/page";
import { LoginClient } from "@/components/pages/LoginClient";
import { LocaleProvider } from "@/lib/i18n/context";
import { proxy } from "@/proxy";
import { getPostLoginPath } from "@/lib/auth/roles";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  getUser: vi.fn(),
  profile: vi.fn(),
  context: vi.fn(),
  cookieSet: vi.fn(),
  createServerClient: vi.fn(),
  adminCreateUser: vi.fn(),
  adminUserUpsert: vi.fn(),
  getSupabaseAdmin: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: mocks.cookieSet }) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error(`redirect:${path}`); },
  RedirectType: { replace: "replace" },
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/auth/session", () => ({ getAuthContext: mocks.context }));
vi.mock("@/lib/auth/auth-context", () => ({
  useAuth: () => ({ user: { id: "stale-user" }, displayName: "Salsa", loading: false }),
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.createServerClient }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: mocks.getSupabaseAdmin }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:9999");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "local-test-key");
  mocks.context.mockResolvedValue(null);
  mocks.signIn.mockResolvedValue({ data: { user: { id: "client", app_metadata: {} } }, error: null });
  mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
  mocks.profile.mockResolvedValue({ data: { role: "CLIENT" }, error: null });
  mocks.adminCreateUser.mockResolvedValue({ data: { user: { id: "new-client-1" } }, error: null });
  mocks.adminUserUpsert.mockResolvedValue({ error: null });
  mocks.getSupabaseAdmin.mockReturnValue({
    auth: { admin: { createUser: mocks.adminCreateUser } },
    from: () => ({ upsert: mocks.adminUserUpsert }),
  });
  mocks.createServerClient.mockImplementation((_url, _key, options) => ({
    auth: {
      signInWithPassword: async (credentials: unknown) => {
        const result = await mocks.signIn(credentials);
        if (result.data.user) options.cookies.setAll([{ name: "session", value: "fresh", options: { path: "/", sameSite: "lax" } }], {});
        return result;
      },
      getUser: mocks.getUser,
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mocks.profile }) }) }),
  }));
});

function credentials(next = "/dashboard") {
  const form = new FormData();
  form.set("email", "client@example.test");
  form.set("password", "local-test-password");
  form.set("next", next);
  return form;
}

describe("server login", () => {
  it("writes the session cookie before redirecting to the requested panel", async () => {
    await expect(signInAction({ error: null }, credentials())).rejects.toThrow("redirect:/dashboard");
    expect(mocks.cookieSet).toHaveBeenCalledWith("session", "fresh", { path: "/", sameSite: "lax" });
    expect(mocks.signIn).toHaveBeenCalledWith({ email: "client@example.test", password: "local-test-password" });
  });

  it("honors administrator roles and blocks client access to admin", async () => {
    await expect(signInAction({ error: null }, credentials("/admin"))).rejects.toThrow("redirect:/dashboard");
    mocks.profile.mockResolvedValue({ data: { role: "ADMIN" }, error: null });
    await expect(signInAction({ error: null }, credentials("/admin/orders"))).rejects.toThrow("redirect:/admin/orders");
  });

  it("keeps invalid credentials and service failures recoverable", async () => {
    mocks.signIn.mockResolvedValue({ data: { user: null }, error: { status: 400 } });
    await expect(signInAction({ error: null }, credentials())).resolves.toEqual({ error: "credentials" });
    mocks.signIn.mockRejectedValue(new Error("offline"));
    await expect(signInAction({ error: null }, credentials())).resolves.toEqual({ error: "unavailable" });
    expect(mocks.cookieSet).not.toHaveBeenCalled();
  });

  it("validates input on the server", async () => {
    await expect(signInAction({ error: null }, new FormData())).resolves.toEqual({ error: "invalid" });
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it.each(["https://example.test", "//example.test", "/\\example.test", "/login?next=/login"])("rejects unsafe or looping destinations %s", (path) => {
    expect(getPostLoginPath("CLIENT", path)).toBe("/dashboard");
  });
});

function registrationForm(email = "ClientDemo@example.test", next = "/dashboard") {
  const form = new FormData();
  form.set("fullName", "Nadia Putri");
  form.set("phone", "085880001993");
  form.set("email", email);
  form.set("password", "local-test-password");
  form.set("next", next);
  return form;
}

describe("server registration without email verification", () => {
  it("creates an immediately confirmed CLIENT user, sets session cookie, and redirects", async () => {
    await expect(registerAction({ error: null }, registrationForm())).rejects.toThrow("redirect:/dashboard");
    expect(mocks.adminCreateUser).toHaveBeenCalledWith({
      email: "clientdemo@example.test",
      password: "local-test-password",
      email_confirm: true,
      user_metadata: { full_name: "Nadia Putri", phone: "085880001993" },
      app_metadata: { role: "CLIENT", auto_confirmed: true },
    });
    expect(mocks.adminUserUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "new-client-1",
        email: "clientdemo@example.test",
        name: "Nadia Putri",
        role: "CLIENT",
      }),
      { onConflict: "id" },
    );
    expect(mocks.signIn).toHaveBeenCalledWith({
      email: "clientdemo@example.test",
      password: "local-test-password",
    });
    expect(mocks.cookieSet).toHaveBeenCalledWith("session", "fresh", { path: "/", sameSite: "lax" });
  });

  it("returns exists when email is already registered", async () => {
    mocks.adminCreateUser.mockResolvedValue({
      data: { user: null },
      error: { status: 422, message: "A user with this email address has already been registered" },
    });
    await expect(registerAction({ error: null }, registrationForm())).resolves.toEqual({ error: "exists" });
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it("validates registration input on the server", async () => {
    const shortForm = new FormData();
    shortForm.set("fullName", "A");
    shortForm.set("email", "not-an-email");
    shortForm.set("password", "123");
    await expect(registerAction({ error: null }, shortForm)).resolves.toEqual({ error: "invalid" });
    expect(mocks.adminCreateUser).not.toHaveBeenCalled();
  });

  it("returns unavailable when supabase admin is missing or sign-in fails", async () => {
    mocks.getSupabaseAdmin.mockReturnValueOnce(null);
    await expect(registerAction({ error: null }, registrationForm())).resolves.toEqual({ error: "unavailable" });
    mocks.signIn.mockResolvedValueOnce({ data: { user: null }, error: { status: 500 } });
    await expect(registerAction({ error: null }, registrationForm())).resolves.toEqual({ error: "unavailable" });
  });
});

describe("login page", () => {
  it.each(["CLIENT", "ADMIN"])("redirects server-verified %s sessions", async (role) => {
    mocks.context.mockResolvedValue({ role });
    await expect(LoginPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(`redirect:${role === "ADMIN" ? "/admin" : "/dashboard"}`);
  });

  it("renders the form when browser user state is stale", async () => {
    const result = await LoginPage({ searchParams: Promise.resolve({ next: "/dashboard" }) });
    const markup = renderToStaticMarkup(<LocaleProvider>{result}</LocaleProvider>);
    expect(markup).toContain('id="auth-email"');
    expect(markup).toContain('name="next" value="/dashboard"');
    expect(markup).not.toContain("Redirecting to your panel");
  });

  it("shows a retry action when the authentication service is unavailable", async () => {
    mocks.context.mockRejectedValue(new Error("offline"));
    const result = await LoginPage({ searchParams: Promise.resolve({}) });
    expect(result.type).toBe(LoginClient);
    const markup = renderToStaticMarkup(<LocaleProvider>{result}</LocaleProvider>);
    expect(markup).toContain("Coba lagi");
    expect(markup).toContain('id="auth-email"');
  });
});

describe("session refresh in proxy", () => {
  it.each([true, false])("forwards refreshed cookies and cache headers with authenticated=%s", async (authenticated) => {
    mocks.getUser.mockImplementation(async () => {
      const options = mocks.createServerClient.mock.calls[0][2];
      options.cookies.setAll([{ name: "session", value: "renewed", options: { path: "/" } }], {
        "Cache-Control": "private, no-store", Pragma: "no-cache", Expires: "0",
      });
      return { data: { user: authenticated ? { id: "client", app_metadata: {} } : null }, error: null };
    });
    const request = new NextRequest("http://localhost:3000/dashboard", { headers: { cookie: "session=expired" } });
    const response = await proxy(request);
    expect(request.cookies.get("session")?.value).toBe("renewed");
    expect(response.cookies.get("session")?.value).toBe("renewed");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("pragma")).toBe("no-cache");
    expect(response.headers.get("expires")).toBe("0");
    if (authenticated) {
      expect(response.headers.get("x-middleware-request-cookie")).toContain("session=renewed");
    } else {
      expect(response.headers.get("location")).toContain("/login?next=%2Fdashboard");
    }
  });
});
