"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { prefersReducedMotion } from "@/engine";
import { site } from "@/data/site";
import { useLocale } from "@/lib/i18n/context";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

export function OurEthosBand() {
  const { locale, dict } = useLocale();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const statementRef = useRef<HTMLHeadingElement | null>(null);
  const statementText = dict.ethosSection.statement;

  useEffect(() => {
    const card = cardRef.current;
    const heading = statementRef.current;
    if (!card || !heading || prefersReducedMotion()) return;

    let splitInstance: SplitText | null = null;
    const ctx = gsap.context(() => {
      splitInstance = SplitText.create(heading, {
        type: "words",
        autoSplit: true,
        onSplit(self) {
          return gsap.fromTo(
            self.words,
            { opacity: 0.48, filter: "blur(6px)" },
            {
              opacity: 1,
              filter: "blur(0px)",
              stagger: 0.08,
              ease: "none",
              scrollTrigger: {
                trigger: card,
                start: "top 82%",
                end: "center 48%",
                scrub: 0.5,
              },
            },
          );
        },
      });
    }, card);

    requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      splitInstance?.revert();
      ctx.revert();
    };
  }, [statementText]);

  const frames = [
    {
      src: site.about.imageSrc,
      alt: locale === "id" ? site.about.imageAltId : site.about.imageAltEn,
      className:
        "left-5 top-8 w-32 aspect-[4/3] sm:left-8 sm:w-44 lg:left-8 lg:top-8 lg:w-64",
      parallax: "-0.07",
    },
    {
      src: site.ritualFrames[0].imageSrc,
      alt:
        locale === "id"
          ? site.ritualFrames[0].altId
          : site.ritualFrames[0].altEn,
      className:
        "left-6 top-[46%] w-28 aspect-[3/4] sm:left-10 sm:w-36 lg:left-10 lg:top-[44%] lg:w-52",
      parallax: "0.08",
    },
    {
      src: site.ritualFrames[1].imageSrc,
      alt:
        locale === "id"
          ? site.ritualFrames[1].altId
          : site.ritualFrames[1].altEn,
      className:
        "right-5 top-8 w-32 aspect-[3/4] sm:right-8 sm:w-40 lg:right-8 lg:top-8 lg:w-56",
      parallax: "-0.08",
    },
    {
      src: site.ritualFrames[2].imageSrc,
      alt:
        locale === "id"
          ? site.ritualFrames[2].altId
          : site.ritualFrames[2].altEn,
      className:
        "right-6 bottom-10 w-32 aspect-square sm:right-10 sm:w-44 lg:right-10 lg:bottom-12 lg:w-60",
      parallax: "0.07",
    },
  ];

  return (
    <section className="bg-ground px-4 pt-20 pb-28 sm:px-6 md:pt-28 md:pb-40">
      <div className="relative mx-auto max-w-[1440px]">
        <div
          ref={cardRef}
          className="relative flex min-h-[82dvh] flex-col justify-center overflow-hidden rounded-[22px] bg-ethos px-6 py-36 text-ethos-fg md:min-h-[88dvh] md:px-20 md:py-48 lg:py-56"
        >
          {/* Asymmetrical corner studio photographs matching Sonder composition */}
          {frames.map((frame) => (
            <div
              key={frame.src}
              aria-hidden="true"
              className={`pointer-events-none absolute hidden overflow-hidden rounded-2xl border border-white/10 shadow-xl md:block ${frame.className}`}
            >
              <div
                data-parallax={frame.parallax}
                className="relative -top-[9%] h-[118%] w-full"
              >
                <Image
                  src={frame.src}
                  alt={frame.alt}
                  fill
                  sizes="260px"
                  className="object-cover"
                />
              </div>
            </div>
          ))}

          <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-2 text-center md:px-8">
            <div className="flex items-center gap-3 text-ethos-fg/80">
              <span aria-hidden="true" className="h-px w-8 bg-current/45" />
              <p className="font-mono text-[11px] uppercase tracking-[0.22em]">
                {dict.ethosSection.eyebrow}
              </p>
              <span aria-hidden="true" className="h-px w-8 bg-current/45" />
            </div>

            <h2
              key={statementText}
              ref={statementRef}
              className="mt-7 max-w-[23ch] font-serif text-[clamp(1.75rem,1.2rem+2.2vw,2.9rem)] font-normal leading-[1.2] tracking-[-0.015em] text-ethos-fg"
            >
              {statementText}
            </h2>
          </div>

          {/* Mobile studio image row so touch viewports see atelier imagery cleanly */}
          <div className="mt-14 grid grid-cols-2 gap-3 md:hidden">
            {frames.slice(0, 2).map((frame) => (
              <div
                key={frame.src}
                className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10"
              >
                <Image
                  src={frame.src}
                  alt={frame.alt}
                  fill
                  sizes="45vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
