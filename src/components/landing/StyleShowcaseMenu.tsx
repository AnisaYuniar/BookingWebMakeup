"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "@/components/transitions/TransitionLink";
import { ArrowRight } from "@phosphor-icons/react";
import { gsap } from "gsap";
import { ease, isTouch, prefersReducedMotion } from "@/engine";
import { styleShowcaseRows } from "@/data/showcase";
import { useLocale } from "@/lib/i18n/context";

export function StyleShowcaseMenu() {
  const { locale, dict } = useLocale();
  const listRef = useRef<HTMLUListElement | null>(null);
  const zCounterRef = useRef(1);
  const activeRowRef = useRef<number | null>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const leftCards = list.querySelectorAll<HTMLElement>("[data-hover-card='left']");
    const rightCards = list.querySelectorAll<HTMLElement>("[data-hover-card='right']");
    gsap.set(leftCards, { autoAlpha: 0, scale: 0.72, rotate: -6, y: 24, x: 0 });
    gsap.set(rightCards, { autoAlpha: 0, scale: 0.72, rotate: 6, y: 24, x: 0 });

    if (prefersReducedMotion()) return;

    const titles = Array.from(
      list.querySelectorAll<HTMLElement>("[data-style-title]"),
    );
    if (titles.length === 0) return;

    let revealed = false;
    const playEntrance = () => {
      if (revealed) return;
      revealed = true;
      gsap.to(titles, {
        yPercent: 0,
        opacity: 1,
        duration: 0.85,
        stagger: 0.07,
        ease: ease.out,
        clearProps: "transform,opacity",
      });
    };

    const rect = list.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 0.92) {
      gsap.fromTo(
        titles,
        { yPercent: 85, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.07,
          ease: ease.out,
          clearProps: "transform,opacity",
        },
      );
      return () => {
        gsap.killTweensOf(titles);
        gsap.set(titles, { clearProps: "transform,opacity" });
      };
    }

    gsap.set(titles, { yPercent: 95, opacity: 0 });
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          playEntrance();
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(list);

    return () => {
      observer.disconnect();
      gsap.killTweensOf(titles);
      gsap.set(titles, { clearProps: "transform,opacity" });
    };
  }, [locale]);

  const enterRowCards = (rowEl: HTMLElement, idx: number) => {
    if (isTouch()) return;
    activeRowRef.current = idx;
    const li = rowEl.closest("li");
    zCounterRef.current += 1;
    if (li) li.style.zIndex = String(zCounterRef.current);

    const leftCard = rowEl.querySelector<HTMLElement>("[data-hover-card='left']");
    const rightCard = rowEl.querySelector<HTMLElement>("[data-hover-card='right']");
    if (!leftCard || !rightCard) return;

    gsap.killTweensOf([leftCard, rightCard]);

    if (prefersReducedMotion()) {
      gsap.set([leftCard, rightCard], { scale: 1, x: 0, y: 0 });
      gsap.set(leftCard, { rotate: -2 });
      gsap.set(rightCard, { rotate: 2 });
      gsap.to([leftCard, rightCard], { autoAlpha: 1, duration: 0.15 });
      return;
    }

    gsap.fromTo(
      leftCard,
      { autoAlpha: 0, scale: 0.72, x: -16, y: 26, rotate: -7 },
      {
        autoAlpha: 1,
        scale: 1,
        x: 0,
        y: 0,
        rotate: -2.5,
        duration: 0.42,
        ease: "power3.out",
        overwrite: "auto",
      },
    );
    gsap.fromTo(
      rightCard,
      { autoAlpha: 0, scale: 0.72, x: 16, y: 26, rotate: 7 },
      {
        autoAlpha: 1,
        scale: 1,
        x: 0,
        y: 0,
        rotate: 2.5,
        duration: 0.42,
        ease: "power3.out",
        overwrite: "auto",
      },
    );
  };

  const throwRowCards = (
    rowEl: HTMLElement,
    idx: number,
    pointerClientY?: number,
  ) => {
    if (isTouch()) return;
    if (activeRowRef.current === idx) {
      activeRowRef.current = null;
    }

    const leftCard = rowEl.querySelector<HTMLElement>("[data-hover-card='left']");
    const rightCard = rowEl.querySelector<HTMLElement>("[data-hover-card='right']");
    if (!leftCard || !rightCard) return;

    gsap.killTweensOf([leftCard, rightCard]);

    if (prefersReducedMotion()) {
      gsap.to([leftCard, rightCard], { autoAlpha: 0, duration: 0.15 });
      return;
    }

    const rect = rowEl.getBoundingClientRect();
    const leavingUp =
      typeof pointerClientY === "number" &&
      pointerClientY < rect.top + rect.height / 2;
    const throwY = leavingUp ? -85 : 110;

    gsap.to(leftCard, {
      autoAlpha: 0,
      scale: 0.58,
      x: -72,
      y: throwY,
      rotate: -16,
      duration: 0.65,
      ease: "power2.out",
      overwrite: "auto",
    });
    gsap.to(rightCard, {
      autoAlpha: 0,
      scale: 0.58,
      x: 72,
      y: throwY,
      rotate: 16,
      duration: 0.65,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  const handleRowPointerMove = (
    e: React.PointerEvent<HTMLAnchorElement>,
    idx: number,
  ) => {
    if (isTouch() || prefersReducedMotion() || activeRowRef.current !== idx) {
      return;
    }
    const row = e.currentTarget;
    const leftCard = row.querySelector<HTMLElement>("[data-hover-card='left']");
    const rightCard = row.querySelector<HTMLElement>("[data-hover-card='right']");
    if (!leftCard || !rightCard) return;

    const rect = row.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;

    gsap.to(leftCard, {
      x: nx * 24,
      y: ny * 14,
      duration: 0.45,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(rightCard, {
      x: nx * -24,
      y: ny * 14,
      duration: 0.45,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  return (
    <section
      aria-label={dict.styleDirectory.centerColumn}
      className="relative isolate z-[var(--z-content)] bg-ground pt-14 pb-28 text-ink md:pt-20 md:pb-36"
    >
      <h2 className="sr-only">{dict.styleDirectory.centerColumn}</h2>

      <div className="shell-editorial grid grid-cols-3 items-center pb-5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
        <span>{dict.styleDirectory.leftColumn}</span>
        <span className="text-center">{dict.styleDirectory.centerColumn}</span>
        <span className="text-right">{dict.styleDirectory.rightColumn}</span>
      </div>

      <ul
        ref={listRef}
        className="divide-y divide-hairline border-y border-hairline"
      >
        {styleShowcaseRows.map((row, idx) => {
          const title = locale === "id" ? row.titleId : row.titleEn;
          const tags = locale === "id" ? row.vibeTagsId : row.vibeTagsEn;
          const leftAlt =
            locale === "id" ? row.leftImage.altId : row.leftImage.altEn;
          const rightAlt =
            locale === "id" ? row.rightImage.altId : row.rightImage.altEn;

          return (
            <li key={row.id} className="relative">
              <Link
                href={row.href}
                onPointerEnter={(e) => enterRowCards(e.currentTarget, idx)}
                onPointerLeave={(e) =>
                  throwRowCards(e.currentTarget, idx, e.clientY)
                }
                onFocus={(e) => enterRowCards(e.currentTarget, idx)}
                onBlur={(e) => throwRowCards(e.currentTarget, idx)}
                onPointerMove={(e) => handleRowPointerMove(e, idx)}
                className="group relative flex min-h-[112px] w-full items-center justify-between gap-4 py-7 transition-colors duration-300 md:min-h-[136px] md:py-9 xl:min-h-[156px]"
              >
                {/* Full-bleed Crimson Velvet sweep on hover/focus */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-ethos opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                />

                <div className="shell-editorial flex items-center justify-between gap-4">
                  {/* Left vibe pills (fade out smoothly when hovered) */}
                  <div className="relative z-10 hidden flex-wrap gap-1.5 transition-opacity duration-200 md:flex md:w-[22%] md:group-hover:opacity-0 md:group-focus-visible:opacity-0">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-ink/20 bg-transparent px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Center giant uppercase Newsreader title switching to italic + VIEW STYLE -> on hover */}
                  <div className="relative z-10 flex flex-1 flex-col items-start transition-colors duration-300 group-hover:text-ethos-fg group-focus-visible:text-ethos-fg md:items-center md:text-center">
                    <span className="inline-block overflow-hidden px-3 py-1">
                      <span
                        data-style-title=""
                        className="inline-block font-serif text-[clamp(1.75rem,1.2rem+2.7vw,4.25rem)] uppercase leading-none tracking-[-0.015em] transition-all duration-300 group-hover:scale-[1.02] group-hover:italic group-focus-visible:italic"
                      >
                        {title}
                      </span>
                    </span>
                    <span className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] opacity-75 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-95 group-focus-visible:opacity-95 md:-translate-y-1 md:opacity-0">
                      <span>{dict.styleDirectory.viewStyle}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </span>
                  </div>

                  {/* Right stacked avatar cluster (fades out cleanly on hover) */}
                  <div className="relative z-10 flex shrink-0 items-center justify-end transition-opacity duration-200 md:w-[22%] md:group-hover:opacity-0 md:group-focus-visible:opacity-0">
                    <div className="flex items-center">
                      {row.avatars.map((avatarSrc, avatarIdx) => (
                        <div
                          key={avatarSrc}
                          className={`relative h-8 w-8 overflow-hidden rounded-full border border-ground bg-surface ${avatarIdx > 0 ? "-ml-2" : ""}`}
                        >
                          <Image
                            src={avatarSrc}
                            alt=""
                            fill
                            sizes="32px"
                            className="object-cover object-top"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Floating borderless cards animated by GSAP (pop in on hover, tossed with inertia on leave) */}
                <div
                  aria-hidden="true"
                  data-hover-card="left"
                  className="pointer-events-none invisible absolute left-[4%] top-1/2 z-20 hidden aspect-[3/4] w-40 -translate-y-1/2 overflow-hidden rounded-xl bg-surface shadow-2xl md:block xl:left-[7%] xl:w-52 2xl:w-60"
                >
                  <Image
                    src={row.leftImage.src}
                    alt={leftAlt}
                    fill
                    sizes="200px"
                    className="object-cover object-top"
                  />
                </div>

                <div
                  aria-hidden="true"
                  data-hover-card="right"
                  className="pointer-events-none invisible absolute right-[4%] top-1/2 z-20 hidden aspect-[3/4] w-40 -translate-y-1/2 overflow-hidden rounded-xl bg-surface shadow-2xl md:block xl:right-[7%] xl:w-52 2xl:w-60"
                >
                  <Image
                    src={row.rightImage.src}
                    alt={rightAlt}
                    fill
                    sizes="200px"
                    className="object-cover object-top"
                  />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
