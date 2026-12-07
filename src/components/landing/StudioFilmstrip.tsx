"use client";

import React from "react";
import Image from "next/image";
import { site } from "@/data/site";
import { useLocale } from "@/lib/i18n/context";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

export function StudioFilmstrip() {
  const { locale, dict } = useLocale();

  return (
    <section className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
          {dict.ritualSection.eyebrow}
        </p>
        <SplitHeadline
          as="h2"
          text={dict.ritualSection.heading}
          className="mt-4 text-[clamp(2rem,1.3rem+2.8vw,3.5rem)] font-medium leading-[1.06] tracking-[-0.025em] text-ink"
        />
        <p className="mt-3 text-base text-muted">{dict.ritualSection.lead}</p>
      </div>

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {site.ritualFrames.map((frame, index) => {
          const title = locale === "id" ? frame.titleId : frame.titleEn;
          const body = locale === "id" ? frame.bodyId : frame.bodyEn;
          const alt = locale === "id" ? frame.altId : frame.altEn;
          const num = String(index + 1).padStart(2, "0");

          return (
            <article
              key={frame.id}
              data-reveal="up"
              data-delay={index > 0 ? String(index * 0.08) : undefined}
              className="flex flex-col"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
                <Image
                  src={frame.imageSrc}
                  alt={alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 31vw"
                  className="object-cover"
                />
              </div>
              <div className="mt-4 flex items-baseline gap-3 border-t border-hairline pt-3">
                <span className="font-mono text-xs tabular-nums text-accent">
                  {num}
                </span>
                <h3 className="text-lg font-medium tracking-[-0.01em] text-ink">
                  {title}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
