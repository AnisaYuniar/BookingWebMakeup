"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "@/components/transitions/TransitionLink";
import { ArrowRight } from "@phosphor-icons/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "@/engine";
import { testimonials } from "@/data/testimonials";
import { useLocale } from "@/lib/i18n/context";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const CARD_TONES = [
  "var(--review-card-0)",
  "var(--review-card-1)",
  "var(--review-card-2)",
  "var(--review-card-3)",
  "var(--review-card-4)",
] as const;

export function TestimonialsBand() {
  const { locale, dict } = useLocale();
  const pinWrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      void Promise.resolve().then(() => setReduced(true));
      return;
    }

    const pinWrapper = pinWrapperRef.current;
    const stage = stageRef.current;
    if (!pinWrapper || !stage) return;

    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", () => {
      const cards = Array.from(
        stage.querySelectorAll<HTMLElement>("[data-review-card]"),
      );
      if (cards.length < 2) return;

      const count = cards.length;
      let cardW = 640;
      let peek = 160;
      const proxy = { p: 0 };

      const computeMetrics = () => {
        const stageW = stage.clientWidth || window.innerWidth;
        cardW = Math.min(Math.round(stageW * 0.44), 860);
        peek = Math.max(84, (stageW - cardW) / (count - 1));
        cards.forEach((card) => {
          card.style.width = `${cardW}px`;
        });
      };

      const renderPositions = () => {
        const travel = Math.max(cardW - peek, 1);
        cards.forEach((card, i) => {
          const x = Math.max(i * peek, i * cardW - proxy.p * travel);
          gsap.set(card, { x });
        });
      };

      computeMetrics();
      renderPositions();

      const tween = gsap.to(proxy, {
        p: count - 1,
        ease: "none",
        onUpdate: renderPositions,
        scrollTrigger: {
          trigger: pinWrapper,
          pin: true,
          scrub: 0.65,
          start: "top 80px",
          end: () => `+=${Math.round((cardW - peek) * (count - 1) * 0.9)}`,
          invalidateOnRefresh: true,
          onRefreshInit: () => {
            computeMetrics();
          },
          onRefresh: () => {
            computeMetrics();
            renderPositions();
          },
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        cards.forEach((card) => {
          card.style.width = "";
          gsap.set(card, { clearProps: "transform" });
        });
      };
    });

    requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => mm.revert();
  }, []);

  return (
    <section
      data-testid="reviews-horizontal-section"
      aria-label={dict.testimonialsSection.heading}
      className="relative isolate z-[var(--z-content)] overflow-x-clip bg-ground pt-6 pb-20 md:pt-10 md:pb-28"
    >
      <div ref={pinWrapperRef} className="w-full py-6 md:py-10">
        <div className="shell-editorial flex flex-wrap items-baseline justify-between gap-4 pb-8 md:pb-10">
          <h2 className="font-sans text-[clamp(2.25rem,1.4rem+3.2vw,4.5rem)] font-medium leading-[1.04] tracking-[-0.03em] text-ink">
            {dict.testimonialsSection.heading}
          </h2>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          </p>
        </div>

        <div
          ref={stageRef}
          className={
            reduced
              ? "flex gap-5 overflow-x-auto px-[var(--gutter)] pb-4"
              : "flex snap-x snap-mandatory gap-4 overflow-x-auto px-[var(--gutter)] pb-4 lg:relative lg:block lg:h-[clamp(465px,52dvh,600px)] lg:snap-none lg:overflow-hidden lg:px-0 lg:pb-0"
          }
        >
          {testimonials.map((item, idx) => {
            const headline = locale === "id" ? item.headlineId : item.headlineEn;
            const quote = locale === "id" ? item.quoteId : item.quoteEn;
            const occasion = locale === "id" ? item.occasionId : item.occasionEn;
            const dateLabel = locale === "id" ? item.dateId : item.dateEn;

            return (
              <article
                key={item.id}
                data-review-card={idx}
                style={{
                  backgroundColor: CARD_TONES[item.toneIndex],
                  zIndex: idx + 1,
                }}
                className={
                  reduced
                    ? "flex min-h-[420px] w-[84vw] max-w-[540px] shrink-0 flex-col justify-between border border-hairline p-7 text-ink md:p-9"
                    : "flex min-h-[420px] w-[84vw] shrink-0 snap-start flex-col justify-between border-y border-l border-hairline p-7 text-ink shadow-[-16px_0_32px_rgba(27,22,21,0.07)] sm:w-[68vw] md:p-10 lg:absolute lg:top-0 lg:left-0 lg:h-full lg:w-[640px] lg:min-h-0"
                }
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="max-w-[21ch] font-sans text-[clamp(1.45rem,1.1rem+1.2vw,2.05rem)] font-medium leading-[1.14] tracking-[-0.025em] text-ink">
                      {headline}
                    </h3>
                    <span
                      aria-hidden="true"
                      className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${
                        idx % 2 === 1 ? "bg-accent" : "bg-ink/25"
                      }`}
                    />
                  </div>

                  <p className="mt-5 max-w-[44ch] text-sm leading-relaxed text-ink/85 md:text-[15px]">
                    &ldquo;{quote}&rdquo;
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-5 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-surface">
                      <Image
                        src={item.avatarSrc}
                        alt={item.clientName}
                        width={36}
                        height={36}
                        sizes="36px"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div>
                      <p className="font-medium text-ink">{item.clientName}</p>
                      <p className="font-mono text-[11px] text-muted tabular-nums">
                        {dateLabel}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono text-[11px] text-muted">
                    {occasion}
                  </span>

                  <Link
                    href="/packages"
                    className="inline-flex items-center gap-1.5 font-medium text-ink transition-colors hover:text-accent"
                  >
                    <span>{dict.testimonialsSection.ctaLabel}</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
