"use client";

import React, { useRef } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Moon, Sun } from "@phosphor-icons/react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import Link from "@/components/transitions/TransitionLink";
import { usePageTransition } from "@/components/transitions/context";
import { useLocale } from "@/lib/i18n/context";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { site } from "@/data/site";

gsap.registerPlugin(useGSAP);

export function TrackingLayout({ children }: { children: React.ReactNode }) {
  const { dict, locale, toggleLocale } = useLocale();
  const { theme, toggleTheme } = useTheme();
  const { phase } = usePageTransition();
  const path = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const entrance = useRef({ path: "", started: false, seen: new WeakSet<Element>() });
  const copy = dict.tracking;
  useGSAP(() => {
    const element = root.current!;
    if (entrance.current.path !== path) entrance.current = { path, started: false, seen: new WeakSet<Element>() };
    // Preserve an outgoing page; only an incoming page waits behind the N.
    element.dataset.trackMotion = entrance.current.started ? "revealed" : "waiting";
    if (phase !== "idle") return;
    entrance.current.started = true;
    const media = gsap.matchMedia();
    media.add({ all: "(min-width: 0px)", reduce: "(prefers-reduced-motion: reduce)" }, context => {
      if (context.conditions?.reduce) { element.dataset.trackMotion = "static"; return; }
      const seen = entrance.current.seen;
      const animations: gsap.core.Tween[] = [];
      let pending = 0;
      const reveal = () => context.add(() => {
        const targets = Array.from(element.querySelectorAll("[data-track-enter]")).filter(node => !seen.has(node));
        if (!targets.length) { if (!pending) element.dataset.trackMotion = "revealed"; return; }
        targets.forEach(node => seen.add(node));
        element.dataset.trackMotion = "revealing";
        pending += 1;
        animations.push(gsap.fromTo(targets, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: "power3.out", onComplete: () => { pending -= 1; if (!pending) element.dataset.trackMotion = "revealed"; } }));
      });
      reveal();
      // Data may arrive after the initial skeleton has entered; reveal each new block once.
      const observer = new MutationObserver(reveal);
      observer.observe(element, { childList: true, subtree: true });
      const finish = () => { animations.forEach(animation => animation.progress(1)); };
      element.addEventListener("focusin", finish);
      return () => { observer.disconnect(); element.removeEventListener("focusin", finish); };
    });
    return () => media.revert();
  }, { scope: root, dependencies: [phase, path], revertOnUpdate: true });

  return <div ref={root} className="tracking-shell" data-testid="tracking-layout" data-track-motion="waiting">
    <div className="tracking-botanical" aria-hidden="true"><svg viewBox="0 0 640 900" fill="none"><g stroke="currentColor" strokeWidth="1.2"><path d="M180 960C510 760 75 540 350 340S450 130 365-80M410 960C210 710 610 460 470 240S480 20 680-50" /><path d="M287 742C136 782 102 645 141 588C245 602 299 661 287 742ZM272 599C409 629 460 528 431 466C329 464 271 522 272 599ZM351 340C199 344 184 233 220 171C314 191 366 260 351 340ZM481 494C595 501 624 405 590 351C517 371 477 424 481 494Z" /><path d="M343 339C242 287 244 224 280 213C318 201 345 261 350 292C332 199 371 165 402 192C437 225 398 284 370 306C444 255 496 283 477 320C461 353 405 350 377 338C444 383 431 434 396 432C359 431 348 381 351 353C324 420 271 428 264 389C260 358 309 338 343 339Z" /><circle cx="358" cy="328" r="15" /></g></svg></div>
    <header className="tracking-header"><div className="tracking-container tracking-header-inner">
      <Link href="/" aria-label="Nicha Home" className="tracking-logo">Nicha</Link>
      <span className="tracking-edition">{copy.edition}</span>
      <nav aria-label={copy.edition} className="tracking-tools">
        <Link href="/" aria-label={copy.home} className="tracking-home"><ArrowLeft size={16} aria-hidden="true" /><span>{copy.home}</span></Link>
        <button onClick={toggleLocale} aria-label={`${locale.toUpperCase()} · ${copy.language}`} type="button" className="tracking-tool tracking-locale">{locale.toUpperCase()}</button>
        <button onClick={toggleTheme} aria-label={theme === "dark" ? copy.themeLight : copy.themeDark} aria-pressed={theme === "dark"} type="button" className="tracking-tool">{theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}</button>
      </nav>
    </div></header>
    <main id="main" tabIndex={-1} className="tracking-container tracking-main">{children}<noscript><p>{copy.noScript}</p></noscript></main>
    <footer className="tracking-footer"><div className="tracking-container tracking-footer-inner"><p>© {new Date().getFullYear()} {site.name}</p><p className="tracking-footer-note">{copy.footer}</p><a href={site.whatsappHref} target="_blank" rel="noopener noreferrer">{copy.help}<ArrowUpRight size={16} aria-hidden="true" /></a></div></footer>
  </div>;
}
