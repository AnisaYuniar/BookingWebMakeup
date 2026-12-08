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
  },
  {
    id: "ethos-chip-kit",
    src: "/images/ritual-kit.jpg",
    altId: "Palet perona pipi rose-beige dan peralatan steril studio",
    altEn: "Rose-beige blush palettes and sanitized studio makeup kit",
  },
  {
    id: "ethos-chip-graduation",
    src: "/images/GRADUATION.JPG",
    altId: "Riasan wisuda segar dan tahan lama oleh Make Up by Nicha",
    altEn: "Fresh long-wear graduation makeup artistry by Make Up by Nicha",
  },
  {
    id: "ethos-chip-engagement",
    src: "/images/Engagement.JPG",
    altId: "Riasan lamaran lembut berdimensi natural untuk kebaya champagne",
    altEn: "Soft sculpted engagement makeup paired with champagne kebaya",
  },
];

// Exact Noho-style continuous swap loop: 2-3 photos open while one snaps closed
// and another pops open in place, smoothly gliding the words on its line outward/inward.
const SWAP_SEQUENCE: ReadonlyArray<readonly [boolean, boolean, boolean, boolean]> = [
  [false, true, true, false],
  [true, true, true, false],
  [true, true, false, true],
  [false, true, true, true],
  [true, false, true, true],
];

const ALL_OPEN: readonly [boolean, boolean, boolean, boolean] = [true, true, true, true];

export function OurEthosBand() {
  const { locale, dict } = useLocale();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [step, setStep] = useState(0);
  const [inView, setInView] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const isReduced = prefersReducedMotion();
    if (isReduced) {
      void Promise.resolve().then(() => setReduced(true));
      return;
    }

    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.15 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || reduced) return;

    const initialPop = window.setTimeout(() => {
      setStep(1);
    }, 550);

    const interval = window.setInterval(() => {
      setStep((prev) => {
        // Loop continuously across phases 1 -> 2 -> 3 -> 4 -> 1
        return prev >= SWAP_SEQUENCE.length - 1 ? 1 : prev + 1;
      });
    }, 1850);

    return () => {
      window.clearTimeout(initialPop);
      window.clearInterval(interval);
    };
  }, [inView, reduced]);

  const activeMask = reduced ? ALL_OPEN : SWAP_SEQUENCE[step];
  const lines = dict.ethosSection.quoteLines;

  return (
    <section
      ref={sectionRef}
      data-testid="ethos-quote"
      aria-label={dict.ethosSection.eyebrow}
      className="bg-ground px-5 py-28 text-ink md:px-10 md:py-44 lg:py-52"
    >
      <div className="mx-auto max-w-[1320px] text-center">
        <h2 className="mx-auto font-sans text-[clamp(1.65rem,0.95rem+2.9vw,3.7rem)] font-medium leading-[1.15] tracking-[-0.03em] text-ink">
          {lines.map(([before, after], idx) => {
            const img = QUOTE_IMAGES[idx];
            const isOpen = activeMask[idx];
            const alt = locale === "id" ? img.altId : img.altEn;

            return (
              <span
                key={img.id}
                className="block md:whitespace-nowrap"
              >
                <span>{before}</span>
                <span
                  data-ethos-chip={idx}
                  data-open={isOpen ? "true" : "false"}
                  className={`inline-flex h-[0.88em] align-[-0.11em] items-center justify-center overflow-hidden rounded-[3px] bg-surface transition-[width,margin] duration-[420ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
                    isOpen ? "mx-[0.18em] w-[1.06em]" : "mx-[0.12em] w-0"
                  }`}
                >
                  <span
                    className={`relative block h-[0.88em] w-[1.06em] shrink-0 transition-transform duration-[420ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
                      isOpen ? "scale-100" : "scale-[0.65]"
                    }`}
                  >
                    <Image
                      src={img.src}
                      alt={alt}
                      fill
                      sizes="96px"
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
