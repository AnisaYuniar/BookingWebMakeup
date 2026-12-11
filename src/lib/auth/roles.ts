export type AppRole = "CLIENT" | "ADMIN";

export function resolveUserRole(
  appMetadataRole?: unknown,
  dbRole?: unknown,
): AppRole {
  if (appMetadataRole === "ADMIN" || dbRole === "ADMIN") {
    return "ADMIN";
  }
  return "CLIENT";
}

export function sanitizeInternalPath(nextPath?: string | null): string | null {
  if (!nextPath) return null;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || /[\\\x00-\x1f\x7f]/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function getPostLoginPath(role: AppRole, nextPath?: string | null): string {
  const safeNext = sanitizeInternalPath(nextPath);
  const pathname = safeNext ? new URL(safeNext, "http://localhost").pathname : null;
  if (safeNext && pathname !== "/login" && pathname !== "/login/") {
    if (safeNext.startsWith("/admin") && role !== "ADMIN") {
      return "/dashboard";
    }
    return safeNext;
  }
  return role === "ADMIN" ? "/admin" : "/dashboard";
}

export function getProxyRedirect(
  pathname: string,
  isAuthenticated: boolean,
  role: AppRole | null,
): string | null {
  if (pathname.startsWith("/admin")) {
    if (!isAuthenticated) {
      return `/login?next=${encodeURIComponent(pathname)}`;
    }
    if (role !== "ADMIN") {
      return "/dashboard";
    }
  }

  if (pathname.startsWith("/dashboard") && !isAuthenticated) {
    return `/login?next=${encodeURIComponent(pathname)}`;
  }

  return null;
}

export function normalizeWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}
