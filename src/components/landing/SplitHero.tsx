"use client";

import React from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { heroMosaicTiles } from "@/data/showcase";
import { useLocale } from "@/lib/i18n/context";
import { SplitHeadline } from "@/components/motion/SplitHeadline";

const SilkPigmentCanvas = dynamic(
  () =>
    import("@/components/motion/SilkPigmentCanvas").then(
      (mod) => mod.SilkPigmentCanvas,
    ),
  { ssr: false },
);

export function SplitHero() {
  const { locale, dict } = useLocale();
  const fullHeadline = `${dict.hero.headlineLine1} ${dict.hero.headlineLine2}`;
  const bottomTagline =
    locale === "id"
      ? "Tata rias bespoke dari Jakarta"
      : "Bespoke makeup artistry from Jakarta";

  return (
    <section className="relative grid min-h-[calc(100dvh-68px)] border-b border-hairline lg:grid-cols-2">
      {/* Left 50%: Pure minimalist Noho editorial headline + bottom-left studio origin line */}
      <div className="relative flex flex-col justify-between px-6 pt-12 pb-8 md:px-10 md:pt-14 md:pb-10 lg:px-14">
        <SilkPigmentCanvas className="pointer-events-none absolute inset-0 z-0 opacity-85" />

        <div className="relative z-10 pt-2 lg:pt-4">
          <SplitHeadline
            as="h1"
            text={fullHeadline}
            intro
            delay={0.05}
            className="max-w-[11ch] text-[clamp(2.85rem,1.5rem+4.2vw,5.25rem)] font-medium leading-[0.96] tracking-[-0.035em] text-ink"
          />
        </div>

        <p className="relative z-10 mt-14 text-sm text-muted lg:mt-0">
          {bottomTagline}
        </p>
      </div>

      {/* Right 50%: Clean staggered 3-row 7-tile visual mosaic without overlays or buttons */}
      <div className="flex items-center border-t border-hairline bg-surface px-5 py-8 md:px-10 md:py-12 lg:border-l lg:border-t-0 lg:px-10">
        <div
          data-reveal="fade"
          data-intro=""
          data-delay="0.1"
          className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:grid-rows-3 lg:gap-3.5"
        >
          {heroMosaicTiles.map((tile, idx) => {
            const alt = locale === "id" ? tile.altId : tile.altEn;

            return (
              <div
                key={tile.id}
                className={`relative aspect-[4/5] overflow-hidden bg-elevated ${tile.gridClass} ${idx === 6 ? "col-span-2 sm:col-span-1" : ""}`}
              >
                <Image
                  src={tile.imageSrc}
                  alt={alt}
                  fill
                  loading={tile.critical ? "eager" : "lazy"}
                  fetchPriority={tile.critical ? "high" : "auto"}
                  data-critical={tile.critical ? "" : undefined}
                  sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 13vw"
                  className="object-cover object-top"
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
