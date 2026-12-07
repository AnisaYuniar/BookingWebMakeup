"use client";

import React from "react";
import Image from "next/image";
import { testimonials } from "@/data/testimonials";
import { useLocale } from "@/lib/i18n/context";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

export function TestimonialsBand() {
  const { locale, dict } = useLocale();

  return (
    <section className="border-t border-hairline bg-ground">
      <div className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-24">
        <div className="flex items-baseline justify-between border-b border-hairline pb-6">
          <SplitHeadline
            as="h2"
            text={dict.testimonialsSection.heading}
            className="text-[clamp(1.75rem,1.2rem+2vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.02em] text-ink"
          />
          <span className="font-mono text-xs tabular-nums text-muted">
            2026
          </span>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {testimonials.map((item, index) => {
            const quote = locale === "id" ? item.quoteId : item.quoteEn;
            const occasion = locale === "id" ? item.occasionId : item.occasionEn;

            return (
              <figure
                key={item.id}
                data-reveal="up"
                data-delay={index > 0 ? String(index * 0.08) : undefined}
                className="flex flex-col justify-between border border-hairline bg-elevated p-6"
              >
                <blockquote className="text-base leading-relaxed text-ink">
                  &ldquo;{quote}&rdquo;
                </blockquote>

                <figcaption className="mt-8 flex items-center gap-3.5 border-t border-hairline pt-4">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-surface">
                    <Image
                      src={item.avatarSrc}
                      alt={item.clientName}
                      width={48}
                      height={48}
                      sizes="48px"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {item.clientName}
                    </p>
                    <p className="font-mono text-xs text-muted tabular-nums">
                      {occasion} &middot; {item.year}
                    </p>
                  </div>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
