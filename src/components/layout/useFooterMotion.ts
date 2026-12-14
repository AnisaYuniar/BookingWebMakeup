"use client";

import { useRef, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** One owner for footer scroll, columns, glyphs, and focus recovery. */
export function useFooterMotion(
  rootRef: RefObject<HTMLElement | null>,
  slotRef: RefObject<HTMLDivElement | null>,
  stageRef: RefObject<HTMLDivElement | null>,
  locale: string,
) {
  const pathname = usePathname();
  const memory = useRef({ path: pathname, revealed: false });

  useGSAP(() => {
    const root = rootRef.current;
    const slot = slotRef.current;
    const stage = stageRef.current;
    if (!root || !slot || !stage) return;
    if (memory.current.path !== pathname) memory.current = { path: pathname, revealed: false };
    const inner = root.querySelector<HTMLElement>("[data-footer-inner]")!;
    const columns = root.querySelectorAll<HTMLElement>("[data-footer-column]");
    const wordmark = root.querySelector<HTMLElement>('[data-testid="footer-wordmark"]')!;
    const letters = wordmark.querySelectorAll("[data-wordmark-letter]");
    const bottom = root.querySelector("[data-footer-bottom]");
    const media = gsap.matchMedia();

    const restoreFlow = () => {
      for (const property of ["position", "left", "right", "top", "bottom"]) {
        stage.style.removeProperty(property);
      }
      root.style.removeProperty("transform");
    };

    media.add({ all: "(min-width: 0px)", reduced: "(prefers-reduced-motion: reduce)" }, (context) => {
      root.dataset.footerParallax = "disabled";
      stage.dataset.footerReveal = "disabled";
      if (context.conditions?.reduced) {
        gsap.set([inner, ...columns, ...letters, bottom], { y: 0, opacity: 1 });
        root.dataset.footerState = "static";
        wordmark.dataset.wordmarkState = "static";
        return;
      }

      let disposed = false;
      let visible = false;
      let wordmarkVisible = false;
      let focusLocked = root.contains(document.activeElement);
      let frame = 0;
      let revealTrigger: ScrollTrigger | undefined;
      let wordmarkStarted = memory.current.revealed;
      const columnReveal = gsap.fromTo(columns, { y: 24, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: "power3.out", paused: true,
      });
      const wordReveal = gsap.timeline({
        paused: true,
        onStart: () => { wordmark.dataset.wordmarkState = "revealing"; },
        onComplete: () => {
          memory.current.revealed = true;
          root.dataset.footerState = "revealed";
        },
      }).fromTo(letters, { y: 260 }, {
        y: 0, duration: 0.9, stagger: 0.12, ease: "power3.out",
        onComplete: () => { wordmark.dataset.wordmarkState = "revealed"; },
      }).fromTo(bottom, { y: 16, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.45, ease: "power3.out",
      });

      const finish = () => {
        wordmarkStarted = true;
        columnReveal.progress(1).pause();
        wordReveal.progress(1).pause();
        wordmark.dataset.wordmarkState = "revealed";
        root.dataset.footerState = "revealed";
        memory.current.revealed = true;
      };
      const reset = () => {
        wordmarkStarted = false;
        columnReveal.pause(0);
        wordReveal.pause(0);
        memory.current.revealed = false;
        root.dataset.footerState = "ready";
        wordmark.dataset.wordmarkState = "ready";
      };
      const syncPlayback = () => {
        if (!visible || document.hidden) {
          columnReveal.pause();
          wordReveal.pause();
          return;
        }
        columnReveal.play();
        if (wordmarkVisible) wordmarkStarted = true;
        if (wordmarkStarted) wordReveal.play();
      };

      // The slot reserves the full footer height. Its exposed window follows the FAQ edge,
      // while the entire footer stays stationary behind it. Tall footers then resume normal
      // scrolling so their first links and final buttons both remain reachable.
      const measure = () => context.add(() => {
        if (disposed) return;
        revealTrigger?.kill();
        revealTrigger = undefined;
        restoreFlow();
        slot.style.removeProperty("height");
        const navHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 68;
        const enabled = window.innerWidth >= 1024 && window.innerHeight > navHeight + 80;
        root.dataset.footerParallax = enabled && !focusLocked ? "active" : "disabled";
        if (enabled && !focusLocked) {
          const height = root.offsetHeight;
          const anchor = Math.max(navHeight, window.innerHeight - height);
          slot.style.height = `${height}px`;
          const renderLayer = () => {
            if (disposed || focusLocked) return;
            const edge = slot.getBoundingClientRect().top;
            if (edge > anchor + 0.5) {
              const top = Math.min(window.innerHeight, edge);
              Object.assign(stage.style, { position: "fixed", left: "0px", right: "0px", top: `${top}px`, bottom: "0px" });
              root.style.transform = `translate3d(0, ${anchor - top}px, 0)`;
              stage.dataset.footerReveal = top >= window.innerHeight ? "concealed" : "pinned";
            } else {
              restoreFlow();
              stage.dataset.footerReveal = "flow";
            }
          };
          revealTrigger = ScrollTrigger.create({
            trigger: slot,
            start: "top bottom",
            end: () => `+=${window.innerHeight - anchor}`,
            onUpdate: renderLayer,
            onRefresh: renderLayer,
          });
          renderLayer();
        } else {
          stage.dataset.footerReveal = "disabled";
        }
      });
      const scheduleMeasure = () => {
        if (disposed) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(measure);
      };
      const onFocusIn = () => context.add(() => {
        focusLocked = true;
        revealTrigger?.disable(false);
        restoreFlow();
        slot.style.removeProperty("height");
        stage.dataset.footerReveal = "disabled";
        root.dataset.footerParallax = "disabled";
        finish();
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const active = document.activeElement as HTMLElement | null;
          if (!active || !root.contains(active)) return;
          active.scrollIntoView({ block: "nearest", behavior: "instant" });
          const top = active.getBoundingClientRect().top;
          const navHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 68;
          if (top < navHeight + 8) window.scrollBy({ top: top - navHeight - 8, behavior: "instant" });
        });
      });
      const onFocusOut = (event: FocusEvent) => {
        if (root.contains(event.relatedTarget as Node | null)) return;
        focusLocked = false;
        scheduleMeasure();
      };

      if (memory.current.revealed || focusLocked) finish();
      else reset();
      const footerObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible && !focusLocked) reset();
        else {
          if (root.dataset.footerState === "ready") root.dataset.footerState = "revealing";
          syncPlayback();
        }
      });
      const wordmarkObserver = new IntersectionObserver(([entry]) => {
        wordmarkVisible = entry.intersectionRatio >= 0.9;
        syncPlayback();
      }, { threshold: [0, 0.9, 1] });
      footerObserver.observe(slot);
      wordmarkObserver.observe(wordmark);
      const resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(root);
      const main = document.getElementById("main");
      if (main) resizeObserver.observe(main);
      window.addEventListener("resize", scheduleMeasure);
      document.addEventListener("visibilitychange", syncPlayback);
      root.addEventListener("focusin", onFocusIn);
      root.addEventListener("focusout", onFocusOut);
      scheduleMeasure();
      void document.fonts.ready.then(scheduleMeasure);

      return () => {
        disposed = true;
        cancelAnimationFrame(frame);
        footerObserver.disconnect();
        wordmarkObserver.disconnect();
        resizeObserver.disconnect();
        window.removeEventListener("resize", scheduleMeasure);
        document.removeEventListener("visibilitychange", syncPlayback);
        root.removeEventListener("focusin", onFocusIn);
        root.removeEventListener("focusout", onFocusOut);
        slot.style.removeProperty("height");
        restoreFlow();
      };
    });
    return () => media.revert();
  }, { scope: rootRef, dependencies: [locale, pathname], revertOnUpdate: true });
}
