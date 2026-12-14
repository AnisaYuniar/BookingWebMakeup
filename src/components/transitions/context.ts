"use client";

import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import type { NavigateOptions, TransitionPhase } from "@/motion/transition-controller";

export type PageTransitionContextValue = {
  readonly phase: TransitionPhase;
  navigate: (href: string, options?: NavigateOptions) => Promise<void>;
  beginLogin: () => void;
  cancelLogin: () => Promise<void>;
};

export const PageTransitionContext = createContext<PageTransitionContextValue | null>(null);

export function usePageTransition(): PageTransitionContextValue {
  const context = useContext(PageTransitionContext);
  const router = useRouter();
  return context ?? {
    phase: "idle",
    navigate: async (href, options) => { if (options?.replace) router.replace(href); else router.push(href); },
    beginLogin: () => {},
    cancelLogin: async () => {},
  };
}
