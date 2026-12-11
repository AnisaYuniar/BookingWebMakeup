"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  boot,
  cleanup,
  clearCurtain,
  enter,
  leave,
  onPage,
  startScroll,
  type PageFn,
} from "./index";

export function Engine({ setup }: { setup?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const mode = useRef<"idle" | "push" | "pop">("idle");
  const first = useRef(true);
  const rescueTimer = useRef<number | null>(null);

  useEffect(() => {
    void boot(setup);
  }, [setup]);

  useEffect(() => {
    const clearRescue = () => {
      if (rescueTimer.current !== null) {
        window.clearTimeout(rescueTimer.current);
        rescueTimer.current = null;
      }
    };

    const onClick = async (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const a = (e.target as Element | null)?.closest("a");
      if (
        !a ||
        (a.target && a.target !== "_self") ||
        a.hasAttribute("download") ||
        a.hasAttribute("data-no-transition")
      ) {
        return;
      }
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) {
        return;
      }
      e.preventDefault();
      if (mode.current !== "idle") return;
      mode.current = "push";
      const href = url.pathname + url.search + url.hash;
      try {
        router.prefetch(href);
        await leave();
        cleanup();
        clearRescue();
        rescueTimer.current = window.setTimeout(() => {
          mode.current = "idle";
          clearCurtain();
          startScroll();
        }, 2000);
        router.push(href, { scroll: false });
      } catch {
        clearRescue();
        mode.current = "idle";
        clearCurtain();
        startScroll();
      }
    };

    const onPop = () => {
      clearRescue();
      mode.current = "pop";
      cleanup();
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      clearRescue();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      mode.current = "idle";
      clearCurtain();
      startScroll();
    };
  }, [router]);

  useEffect(() => {
    if (rescueTimer.current !== null) {
      window.clearTimeout(rescueTimer.current);
      rescueTimer.current = null;
    }
    if (first.current) {
      first.current = false;
      clearCurtain();
      return;
    }
    const pop = mode.current === "pop";
    mode.current = "idle";
    void enter({ transition: !pop, scrollTop: !pop });
  }, [pathname]);

  return null;
}

export function usePage(fn: PageFn) {
  useEffect(() => onPage(fn), [fn]);
}
