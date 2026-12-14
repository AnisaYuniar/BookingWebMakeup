import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initScroll, resetScroll, startScroll } from "./scroll";
import { initReveals } from "./reveal";
import { initCursor, initMagnetic } from "./interactions";
import { prefersReducedMotion } from "./env";
import { isStandaloneRoute } from "@/lib/standalone-route";

export { onScroll, scrollState, scrollToTarget, stopScroll, startScroll } from "./scroll";
export { ease, isTouch, isMobile, prefersReducedMotion } from "./env";

export type PageFn = (page: { intro: gsap.core.Timeline; path: string }) => void | (() => void);
const pageFns = new Set<PageFn>();
const cleanups: (() => void)[] = [];
let ctx: gsap.Context | null = null;
let intro: gsap.core.Timeline | null = null;
let ready = false;
let booted = false;
let disposeCursor: (() => void) | undefined;

export const isPageReady = () => ready;
export const suspendPage = () => { ready = false; };

export function onPage(fn: PageFn) {
  pageFns.add(fn);
  if (ready) runPageFn(fn);
  return () => {
    pageFns.delete(fn);
  };
}

function runPageFn(fn: PageFn) {
  ctx?.add(() => {
    if (!intro) return;
    const cleanupFn = fn({ intro, path: window.location.pathname });
    if (typeof cleanupFn === "function") cleanups.push(cleanupFn);
  });
}

export function syncFlags() {
  const h = document.documentElement.classList;
  h.add("js", "is-booted");
  h.toggle("motion", !prefersReducedMotion());
}

function initPage() {
  syncFlags();
  document.getElementById("cursor")?.classList.remove("is-active");
  ctx = gsap.context(() => {
    intro = initReveals(document);
    const disposeMagnetic = initMagnetic(document);
    if (disposeMagnetic) cleanups.push(disposeMagnetic);
  });
  ready = true;
  pageFns.forEach(runPageFn);
  requestAnimationFrame(() => ScrollTrigger.refresh());
}

export function preparePage({ scrollTop = false, restoreTop }: { scrollTop?: boolean; restoreTop?: number } = {}) {
  cleanup();
  syncFlags();
  if (!booted) {
    booted = true;
    initScroll();
  }
  if (scrollTop || restoreTop !== undefined) resetScroll(restoreTop ?? 0);
  if (scrollTop && window.location.hash) {
    const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    if (target) resetScroll(window.scrollY + target.getBoundingClientRect().top);
  }
  if (!isStandaloneRoute(window.location.pathname)) {
    disposeCursor = initCursor();
    initPage();
  }
}

export function cleanup() {
  disposeCursor?.();
  disposeCursor = undefined;
  ready = false;
  cleanups.splice(0).forEach((fn) => fn());
  ctx?.revert();
  ctx = null;
  intro = null;
}

export function playPageIntro() {
  startScroll();
  intro?.play();
}
