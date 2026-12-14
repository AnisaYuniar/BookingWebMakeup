"use client";

import React, { useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { useLocale } from "@/lib/i18n/context";

gsap.registerPlugin(useGSAP);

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

// Close or open one photo per beat so only its surrounding words move.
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
  const hasRevealed = useRef(false);

  useGSAP(() => {
    const section = sectionRef.current;
    if (!section) return;
    const heading = section.querySelector("h2")!;
    const lines = section.querySelectorAll<HTMLElement>("[data-ethos-line]");
    const chips = Array.from(section.querySelectorAll<HTMLElement>("[data-ethos-chip]"));
    const media = gsap.matchMedia();

    media.add({ all: "(min-width: 0px)", reduced: "(prefers-reduced-motion: reduce)" }, (context) => {
      chips.forEach((chip) => { chip.dataset.open = "true"; });
      gsap.set(chips, { width: "0.94em", marginLeft: "0.17em", marginRight: "0.17em", opacity: 1 });
      gsap.set(chips.map((chip) => chip.firstElementChild), { scale: 1 });
      section.dataset.ethosPlaying = "false";

      if (context.conditions?.reduced) {
        gsap.set(lines, { yPercent: 0 });
        section.dataset.ethosState = "static";
        return;
      }

      let visible = false;
      const breathing = gsap.timeline({ paused: true, repeat: -1 });
      let previous = ALL_OPEN;
      for (const step of BREATHING_STEPS) {
        const at = breathing.duration() + step.delayMs / 1000;
        step.mask.forEach((open, index) => {
          if (open === previous[index]) return;
          const chip = chips[index];
          breathing.to(chip, {
            width: open ? "0.94em" : "0em",
            marginLeft: open ? "0.17em" : "0.06em",
            marginRight: open ? "0.17em" : "0.06em",
            opacity: open ? 1 : 0,
            duration: 0.52,
            ease: "power3.out",
            onStart: () => { chip.dataset.open = String(open); },
          }, at).to(chip.firstElementChild, {
            scale: open ? 1 : 0.58,
            duration: 0.52,
            ease: "power3.out",
          }, at);
        });
        previous = step.mask;
      }

      const reveal = gsap.fromTo(lines, { yPercent: 110 }, {
        yPercent: 0,
        duration: 0.8,
        stagger: 0.09,
        ease: "power3.out",
        paused: true,
        onComplete: () => {
          hasRevealed.current = true;
          section.dataset.ethosState = "revealed";
          syncPlayback();
        },
      });

      const syncPlayback = () => {
        const playing = visible && !document.hidden;
        section.dataset.ethosPlaying = String(playing);
        if (!playing) {
          reveal.pause();
          breathing.pause();
        } else if (hasRevealed.current) {
          breathing.play();
        } else {
          section.dataset.ethosState = "revealing";
          reveal.play();
        }
      };

      if (hasRevealed.current) {
        reveal.progress(1).pause();
        section.dataset.ethosState = "revealed";
      } else {
        section.dataset.ethosState = "ready";
      }
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncPlayback();
      }, { threshold: 0.12 });
      observer.observe(heading);
      document.addEventListener("visibilitychange", syncPlayback);
      return () => {
        observer.disconnect();
        document.removeEventListener("visibilitychange", syncPlayback);
      };
    });
    return () => media.revert();
  }, { scope: sectionRef, dependencies: [locale], revertOnUpdate: true });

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
            const alt = locale === "id" ? img.altId : img.altEn;

            return (
              <span key={img.id} className="ethos-line-mask">
                <span data-ethos-line className="block md:whitespace-nowrap">
                  <span>{before}</span>
                  <span
                    data-ethos-chip={idx}
                    data-open="true"
                    className={`mx-[0.17em] inline-flex h-[0.92em] w-[0.94em] align-[-0.13em] items-center justify-center overflow-hidden rounded-[4px] ${img.tintClass}`}
                  >
                    <span className="relative block h-[0.92em] w-[0.94em] shrink-0">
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
              </span>
            );
          })}
        </h2>
      </div>
    </section>
  );
}
