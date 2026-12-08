"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "@/engine";
import { useLocale } from "@/lib/i18n/context";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function ArtistSpotlightCard() {
  const { dict } = useLocale();
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const spot = dict.artistSpotlight;

  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const staggerItems = card.querySelectorAll<HTMLElement>("[data-artist-stagger]");
      const portrait = card.querySelector<HTMLElement>("[data-artist-portrait]");

      // Bi-directional scroll entrance & exit for the pink card (pure geometric transform so color stays rich & WCAG-compliant)
      const cardTl = gsap.timeline({
        scrollTrigger: {
          trigger: card,
          start: "top 95%",
          end: "bottom 5%",
          scrub: 0.6,
        },
      });
      cardTl
        .fromTo(
          card,
          { y: 76, scale: 0.93 },
          { y: 0, scale: 1, duration: 0.28, ease: "power2.out" },
        )
        .to(card, { y: 0, scale: 1, duration: 0.44, ease: "none" })
        .to(card, {
          y: -56,
          scale: 0.94,
          duration: 0.28,
          ease: "power2.in",
        });

      // Reversible staggered enter/out for typography, bio, and quote on scroll up & down
      gsap.fromTo(
        staggerItems,
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.085,
          duration: 0.68,
          ease: "power3.out",
          scrollTrigger: {
            trigger: card,
            start: "top 82%",
            end: "bottom 18%",
            toggleActions: "play reverse play reverse",
          },
        },
      );

      // Bi-directional entrance & exit glide for Nicha's cutout portrait
      if (portrait) {
        const portraitTl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: "top 95%",
            end: "bottom 5%",
            scrub: 0.55,
          },
        });
        portraitTl
          .fromTo(
            portrait,
            { y: 92, scale: 0.9, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.3, ease: "power2.out" },
          )
          .to(portrait, { y: 0, scale: 1, opacity: 1, duration: 0.42, ease: "none" })
          .to(portrait, {
            y: -36,
            scale: 0.94,
            opacity: 0.4,
            duration: 0.28,
            ease: "power2.in",
          });
      }
    }, section);

    requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      data-testid="artist-spotlight-card"
      aria-label={spot.artistName}
      className="relative isolate z-[var(--z-content)] bg-ground pt-2 pb-20 md:pt-4 md:pb-28"
    >
      {/* Decorative serif marquee strip echoing the Sonder artist band */}
      <div
        aria-hidden="true"
        className="overflow-hidden pb-3 select-none md:pb-5"
      >
        <div className="artist-marquee-track">
          {[0, 1].map((group) => (
            <div
              key={group}
              className="flex shrink-0 items-center gap-8 pr-8 font-serif text-[clamp(2.8rem,1.6rem+5.6vw,6.4rem)] italic leading-[0.88] tracking-[-0.02em] text-accent uppercase"
            >
            </div>
          ))}
        </div>
      </div>

      {/* Single dusty-rose pink editorial artist spotlight card spanning nearly full viewport width */}
      <div className="mx-auto w-full max-w-[var(--container-editorial)] px-[var(--gutter-card)]">
        <div
          ref={cardRef}
          className="relative flex flex-col justify-between overflow-hidden rounded-[22px] bg-artist-pink px-6 pt-7 pb-0 text-artist-pink-fg md:px-12 md:pt-10 lg:min-h-[82dvh] xl:px-16 xl:pt-11"
        >
          <div>
            {/* Top micro header bar */}
            <div
              data-artist-stagger
              className="flex items-center justify-between font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-artist-pink-fg sm:text-[11px]"
            >
              <span>{spot.roleLabel}</span>
              <span>{spot.brandLabel}</span>
            </div>

            {/* Centered specialty line */}
            <p
              data-artist-stagger
              className="mt-7 text-center font-serif text-base italic tracking-[0.01em] text-artist-pink-fg md:mt-10 md:text-lg xl:text-xl"
            >
              {spot.specialties.map((item, idx) => (
                <React.Fragment key={item}>
                  {idx > 0 ? <span className="mx-2.5 opacity-70">&middot;</span> : null}
                  <span>{item}</span>
                </React.Fragment>
              ))}
            </p>

            {/* Monumental display name behind portrait cutout */}
            <h2
              data-artist-stagger
              className="relative z-10 mt-3 text-center font-serif text-[clamp(3rem,1.4rem+8.6vw,11.2rem)] font-normal uppercase leading-[0.88] tracking-[-0.02em] text-artist-pink-fg select-none md:mt-4"
            >
              {spot.artistName}
            </h2>
          </div>

          {/* Layered 3-column lower showcase: Left bio | Large centered cutout flush to floor | Right quote */}
          <div className="relative z-20 -mt-10 grid grid-cols-1 items-end gap-8 sm:-mt-16 md:-mt-24 lg:-mt-32 lg:grid-cols-12 lg:gap-8 xl:-mt-40">
            <div
              data-artist-stagger
              className="relative z-30 order-2 pb-4 lg:order-1 lg:col-span-4 lg:pb-16 xl:pb-20"
            >
              <p className="max-w-[34ch] text-sm leading-relaxed text-artist-pink-fg md:text-base xl:text-[1.05rem]">
                {spot.bio}
              </p>
            </div>

            <div className="order-1 flex justify-center self-end overflow-visible lg:order-2 lg:col-span-4">
              <div
                data-artist-portrait
                className="pointer-events-none relative aspect-[1080/1093] w-[min(86vw,380px)] shrink-0 translate-x-[7%] select-none sm:w-[460px] md:w-[560px] lg:w-[clamp(560px,42vw,840px)]"
              >
                <Image
                  src="/images/profile.png"
                  alt={spot.portraitAlt}
                  fill
                  sizes="(max-width: 640px) 380px, (max-width: 1024px) 560px, 44vw"
                  className="object-contain object-bottom drop-shadow-[0_18px_28px_rgba(45,10,20,0.22)]"
                />
              </div>
            </div>

            <div
              data-artist-stagger
              className="relative z-30 order-3 pb-10 lg:col-span-4 lg:pb-16 lg:text-right xl:pb-20"
            >
              <blockquote className="max-w-[26ch] font-serif text-lg leading-[1.32] text-artist-pink-fg md:text-[1.45rem] xl:text-[1.75rem] lg:ml-auto">
                {spot.quote}
              </blockquote>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
