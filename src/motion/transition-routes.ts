export type TransitionIntent = "welcome";

function pathOf(href: string): string {
  return new URL(href, "https://nicha.local").pathname.replace(/\/$/, "") || "/";
}

function within(path: string, root: string) {
  return path === root || path.startsWith(`${root}/`);
}

export function getTransitionTitle(href: string): string {
  const path = pathOf(href);
  if (within(path, "/lookbook")) return "Gallery";
  if (path === "/about") return "Artist";
  if (within(path, "/packages")) return "Packages";
  if (path === "/find-me") return "Find Me";
  if (path === "/login") return "Login";
  if (path.includes("/payment/")) return "Payment";
  if (path === "/book") return "Book Session";
  if (within(path, "/track")) return "Track Ticket";
  if (within(path, "/dashboard")) return "Dashboard";
  if (within(path, "/admin")) return "Admin";
  return "Nicha";
}

export function shouldAnimateTransition(from: string, to: string): boolean {
  if (!to.startsWith("/") || to.startsWith("//")) return false;
  const source = pathOf(from);
  const destination = pathOf(to);
  if (source === destination) return false;
  return !["/admin", "/dashboard"].some((root) => within(source, root) && within(destination, root));
}
