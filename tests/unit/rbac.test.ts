import { describe, expect, it } from "vitest";
import {
  getPostLoginPath,
  getProxyRedirect,
  normalizeWhatsAppPhone,
  resolveUserRole,
} from "@/lib/auth/roles";

describe("RBAC role & routing rules", () => {
  it("grants ADMIN only when explicitly ADMIN", () => {
    expect(resolveUserRole("ADMIN", "CLIENT")).toBe("ADMIN");
    expect(resolveUserRole(undefined, "ADMIN")).toBe("ADMIN");
    expect(resolveUserRole("CLIENT", "CLIENT")).toBe("CLIENT");
    expect(resolveUserRole(undefined, undefined)).toBe("CLIENT");
  });

  it("blocks unauthenticated and CLIENT access to /admin routes", () => {
    expect(getProxyRedirect("/admin", false, null)).toBe(
      "/login?next=%2Fadmin",
    );
    expect(getProxyRedirect("/admin/orders", false, null)).toBe(
      "/login?next=%2Fadmin%2Forders",
    );
    expect(getProxyRedirect("/admin", true, "CLIENT")).toBe("/dashboard");
    expect(getProxyRedirect("/admin/schedule", true, "CLIENT")).toBe(
      "/dashboard",
    );
    expect(getProxyRedirect("/admin", true, "ADMIN")).toBeNull();
  });

  it("requires authentication for /dashboard only", () => {
    expect(getProxyRedirect("/dashboard", false, null)).toBe(
      "/login?next=%2Fdashboard",
    );
    expect(getProxyRedirect("/dashboard", true, "CLIENT")).toBeNull();
    expect(getProxyRedirect("/dashboard", true, "ADMIN")).toBeNull();
    expect(getProxyRedirect("/", false, null)).toBeNull();
  });

  it("routes post-login safely by role and prevents open redirect", () => {
    expect(getPostLoginPath("ADMIN")).toBe("/admin");
    expect(getPostLoginPath("CLIENT")).toBe("/dashboard");
    expect(getPostLoginPath("CLIENT", "/admin/orders")).toBe("/dashboard");
    expect(getPostLoginPath("ADMIN", "/admin/orders")).toBe("/admin/orders");
    expect(getPostLoginPath("CLIENT", "//evil.com")).toBe("/dashboard");
  });

  it("normalizes Indonesian WhatsApp numbers", () => {
    expect(normalizeWhatsAppPhone("0858-8000-1993")).toBe("6285880001993");
    expect(normalizeWhatsAppPhone("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsAppPhone("812345678")).toBe("62812345678");
  });
});
