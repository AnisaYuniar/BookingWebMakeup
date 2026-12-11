"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function LegacyBookRedirect({ code, token }: { code: string; token: string | null }) {
  const router = useRouter();

  useEffect(() => {
    const normalized = code.trim().toUpperCase();
    if (token) window.sessionStorage.setItem(`nicha-token-${normalized}`, token);
    const storedToken = token ?? window.sessionStorage.getItem(`nicha-token-${normalized}`);
    const path = window.location.hash === "#payment" && storedToken
      ? `/guest/payment/${encodeURIComponent(normalized)}`
      : `/track/${encodeURIComponent(normalized)}`;
    router.replace(path);
  }, [code, router, token]);

  return <p role="status" className="shell-app py-16 text-sm text-muted">Membuka tiket...</p>;
}
