export function isStandaloneRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === "/book") return true;
  return ["/admin", "/dashboard", "/guest", "/track"].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
