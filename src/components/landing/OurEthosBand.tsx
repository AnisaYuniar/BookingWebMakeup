"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { prefersReducedMotion } from "@/engine";
import { useLocale } from "@/lib/i18n/context";

type InlineQuoteImage = {
  id: string;
  src: string;
  altId: string;
  altEn: string;
  tintClass: string;
};

const QUOTE_IMAGES: [
  InlineQuoteImage,
  InlineQuoteImage,
  InlineQuoteImage,
  InlineQuoteImage,
] = [
  {
    id: "ethos-chip-atelier",
    src: "/images/hero-atelier.jpg",
    altId: "Potret riasan atelier Make Up by Nicha dengan tekstur kulit halus",
    altEn: "Make Up by Nicha atelier portrait with luminous natural skin texture",
    tintClass: "bg-blush",
  },
  {
    id: "ethos-chip-kit",
    src: "/images/ritual-kit.jpg",
    altId: "Palet perona pipi rose-beige dan peralatan steril studio",
    altEn: "Rose-beige blush palettes and sanitized studio makeup kit",
    tintClass: "bg-surface",
  },
  {
    id: "ethos-chip-graduation",
    src: "/images/GRADUATION.JPG",
    altId: "Riasan wisuda segar dan tahan lama oleh Make Up by Nicha",
    altEn: "Fresh long-wear graduation makeup artistry by Make Up by Nicha",
    tintClass: "bg-blush",
  },
  {
    id: "ethos-chip-engagement",
    src: "/images/Engagement.JPG",
    altId: "Riasan lamaran lembut berdimensi natural untuk kebaya champagne",
    altEn: "Soft sculpted engagement makeup paired with champagne kebaya",
    tintClass: "bg-surface",
  },
];

type BreathingStep = {
  mask: readonly [boolean, boolean, boolean, boolean];
  delayMs: number;
};

// Video 1 (Noho) single-chip asynchronous breathing choreography:
// 2-3 square tiles stay open while strictly ONE tile closes or pops open per beat,
// smoothly gliding the words on that line outward/inward with spring-like poise.
const BREATHING_STEPS: readonly BreathingStep[] = [
  { mask: [true, true, true, false], delayMs: 1100 },
  { mask: [true, true, false, false], delayMs: 740 },
  { mask: [true, true, false, true], delayMs: 1120 },
  { mask: [false, true, false, true], delayMs: 740 },
  { mask: [false, true, true, true], delayMs: 1120 },
  { mask: [false, false, true, true], delayMs: 740 },
  { mask: [true, false, true, true], delayMs: 1120 },
  { mask: [true, true, true, true], delayMs: 880 },
];

const ALL_OPEN: readonly [boolean, boolean, boolean, boolean] = [
  true,
  true,
  true,
  true,
];

export function OurEthosBand() {
  const { locale, dict } = useLocale();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      void Promise.resolve().then(() => setReduced(true));
      return;
    }

    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.12 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || reduced) return;

    const current = BREATHING_STEPS[stepIndex];
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => (prev + 1) % BREATHING_STEPS.length);
    }, current.delayMs);

    return () => window.clearTimeout(timer);
  }, [inView, reduced, stepIndex]);

  const activeMask = reduced ? ALL_OPEN : BREATHING_STEPS[stepIndex].mask;
  const lines = dict.ethosSection.quoteLines;

  return (
    <section
      ref={sectionRef}
      data-testid="ethos-quote"
      aria-label={dict.ethosSection.eyebrow}
      className="bg-ground px-[var(--gutter)] py-28 text-ink md:py-44 lg:py-52"
    >
      <div className="mx-auto max-w-[min(92vw,1760px)] text-center">
        <h2 className="mx-auto font-sans text-[clamp(1.65rem,0.9rem+3.1vw,4.65rem)] font-medium leading-[1.12] tracking-[-0.035em] text-ink">
          {lines.map(([before, after], idx) => {
            const img = QUOTE_IMAGES[idx];
            const isOpen = activeMask[idx];
            const alt = locale === "id" ? img.altId : img.altEn;

            return (
              <span key={img.id} className="block md:whitespace-nowrap">
                <span>{before}</span>
                <span
                  data-ethos-chip={idx}
                  data-open={isOpen ? "true" : "false"}
                  className={`inline-flex h-[0.92em] align-[-0.13em] items-center justify-center overflow-hidden rounded-[4px] ${img.tintClass} transition-[width,margin,opacity] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isOpen
                      ? "mx-[0.17em] w-[0.94em] opacity-100"
                      : "mx-[0.06em] w-0 opacity-0"
                  }`}
                >
                  <span
                    className={`relative block h-[0.92em] w-[0.94em] shrink-0 transition-transform duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? "scale-100" : "scale-[0.58]"
                    }`}
                  >
                    <Image
                      src={img.src}
                      alt={alt}
                      fill
                      sizes="110px"
                      className="object-cover object-top"
                    />
                  </span>
                </span>
                <span>{after}</span>
              </span>
            );
          })}
        </h2>
      </div>
    </section>
  );
}
