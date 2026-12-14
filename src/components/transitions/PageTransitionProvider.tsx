"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PageTransitionController, type TransitionDriver, type TransitionPhase } from "@/motion/transition-controller";
import { createTransitionAnimation } from "@/motion/transition-animation";
import { NICHA_N_PATH } from "@/motion/n-silhouette";
import { createTransitionHistory } from "@/motion/transition-history";
import { waitForCriticalAssets } from "@/engine/loader";
import { cleanup, playPageIntro, preparePage, startScroll, stopScroll, suspendPage } from "@/engine";
import { PageTransitionContext, type PageTransitionContextValue } from "./context";

export function PageTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<PageTransitionController | null>(null);
  const currentPath = useRef(pathname);
  const [phase, setPhase] = useState<TransitionPhase>("covered");
  const maskId = `nicha-transition-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    const root = rootRef.current!;
    const content = contentRef.current!;
    const animation = createTransitionAnimation(root);
    const assets = new AbortController();
    const history = createTransitionHistory();
    let oldOverflow: string | undefined;
    let oldFocus: HTMLElement | null = null;
    let lockedPath = currentPath.current;
    let prepared = false;
    const unlock = () => {
      content.inert = false;
      if (oldOverflow !== undefined) document.documentElement.style.overflow = oldOverflow;
      oldOverflow = undefined;
      startScroll();
      document.documentElement.classList.add("is-loaded");
      playPageIntro();
      const restoreFocus = oldFocus?.isConnected && oldFocus !== document.body && lockedPath === window.location.pathname;
      const focus = restoreFocus || !prepared ? oldFocus : document.querySelector<HTMLElement>("#main, h1");
      if (focus?.isConnected) {
        if (!restoreFocus && !focus.hasAttribute("tabindex")) focus.setAttribute("tabindex", "-1");
        focus.focus({ preventScroll: true });
      }
    };
    const driver: TransitionDriver = {
      ...animation,
      lock() {
        history.capture();
        oldFocus = document.activeElement as HTMLElement | null;
        lockedPath = currentPath.current;
        prepared = false;
        if (oldOverflow === undefined) oldOverflow = document.documentElement.style.overflow;
        content.inert = true;
        document.documentElement.style.overflow = "hidden";
        stopScroll();
        // New route effects wait for the entrance without erasing the current page mid-sweep.
        suspendPage();
      },
      unlock,
      prepare({ resetScroll }) {
        prepared = true;
        preparePage({ scrollTop: resetScroll, restoreTop: resetScroll ? undefined : history.offset() });
        stopScroll();
      },
      commit(href, replace) {
        router.prefetch(href);
        if (new URL(href, window.location.href).pathname !== window.location.pathname) cleanup();
        if (replace) router.replace(href, { scroll: false });
        else router.push(href, { scroll: false });
      },
    };
    const controller = new PageTransitionController(driver, currentPath.current);
    controllerRef.current = controller;
    const unsubscribe = controller.subscribe(() => {
      const state = controller.getSnapshot();
      setPhase(state.phase);
      root.dataset.phase = state.phase;
      root.dataset.transitionTitle = state.label;
      root.setAttribute("aria-hidden", String(state.phase === "idle"));
      document.documentElement.dataset.pageTransition = state.phase;
      const status = root.querySelector<HTMLElement>("[data-transition-status]")!;
      const announcement = state.phase === "idle" ? "" : state.label ? `Loading ${state.label}` : "Signing in";
      if (status.textContent !== announcement) status.textContent = announcement;
    });
    void controller.start(waitForCriticalAssets(assets.signal));
    const onPop = (event: PopStateEvent) => history.traverse(event.state, () => controller.historyTraversal(window.location.pathname));
    window.addEventListener("popstate", onPop);
    // A boundary error may commit without changing pathname. Never leave the app inert.
    const onError = () => { void controller.cancelLogin(); };
    window.addEventListener("unhandledrejection", onError);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("unhandledrejection", onError);
      unsubscribe();
      assets.abort();
      controller.dispose();
      controllerRef.current = null;
      history.dispose();
      animation.dispose();
      cleanup();
    };
  }, [router]);

  useEffect(() => {
    // Child effects and streamed route content must mount before its entrance is prepared.
    let secondFrame = 0;
    const frame = requestAnimationFrame(() => { secondFrame = requestAnimationFrame(() => {
      controllerRef.current?.routeCommitted(pathname);
      currentPath.current = pathname;
    }); });
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(secondFrame); };
  }, [pathname]);

  const actions = useMemo<Omit<PageTransitionContextValue, "phase">>(() => ({
    navigate(href, options = {}) {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin || !["http:", "https:"].includes(url.protocol)) {
        window.location.assign(url.href);
        return Promise.resolve();
      }
      const path = url.pathname + url.search + url.hash;
      return controllerRef.current?.navigate(path, options) ?? Promise.resolve();
    },
    beginLogin: () => controllerRef.current?.beginLogin(),
    cancelLogin: () => controllerRef.current?.cancelLogin() ?? Promise.resolve(),
  }), []);
  const value = useMemo<PageTransitionContextValue>(() => ({ ...actions, phase }), [actions, phase]);

  return (
    <PageTransitionContext.Provider value={value}>
      <div ref={contentRef} data-transition-content>{children}</div>
      <div ref={rootRef} id="page-transition" data-testid="page-transition" data-phase="covered" data-transition-title="Nicha">
        <svg aria-hidden="true" className="page-transition-sweep" width="100%" height="100%">
          <defs>
            <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
              <path data-transition-n d={NICHA_N_PATH} fill="none" stroke="white" strokeWidth="10000" strokeLinejoin="round" strokeLinecap="round" />
            </mask>
          </defs>
          <rect data-transition-pigment width="100%" height="100%" fill="var(--bg-ethos)" mask={`url(#${maskId})`} />
        </svg>
        <div className="page-transition-title-mask" aria-hidden="true"><span data-transition-label>Nicha</span></div>
        <span data-transition-status className="sr-only" role="status" aria-live="polite">Loading Nicha</span>
      </div>
    </PageTransitionContext.Provider>
  );
}

