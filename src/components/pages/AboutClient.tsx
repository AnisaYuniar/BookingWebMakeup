"use client";

import React, { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { ArrowUpRight } from "@phosphor-icons/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "@/engine";
import { site } from "@/data/site";
import { useLocale } from "@/lib/i18n/context";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

function FlourishOrnament({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      width="32"
      height="10"
      viewBox="0 0 32 10"
      fill="none"
      aria-hidden="true"
      className={flip ? "scale-x-[-1] opacity-85" : "opacity-85"}
    >
      <path
        d="M1 5C5.5 5 7 1.5 11.5 1.5C15.5 1.5 16.5 8.5 21 8.5C24.5 8.5 26.5 5 31 5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AboutClient() {
  const { dict } = useLocale();
  const rootRef = useRef<HTMLElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const quoteSectionRef = useRef<HTMLElement | null>(null);

  const spot = dict.artistSpotlight;
  const about = dict.aboutPage;

  const quoteWords = useMemo(() => {
    const tokens = about.pullQuote.trim().split(/\s+/);
    return tokens.map((word, index) => {
      if (index === 0) return `\u201C${word}`;
      if (index === tokens.length - 1) return `${word}\u201D`;
      return word;
    });
  }, [about.pullQuote]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      if (curtainRef.current) {
        gsap.fromTo(
          curtainRef.current,
          { scale: 0.965, y: 24 },
          {
            scale: 1,
            y: 0,
            ease: "none",
            scrollTrigger: {
              trigger: curtainRef.current,
              start: "top 96%",
              end: "top 24%",
              scrub: 0.45,
            },
          },
        );
      }

      if (quoteSectionRef.current) {
        const words = Array.from(
          quoteSectionRef.current.querySelectorAll<HTMLElement>(
            "[data-quote-word]",
          ),
        );
        const signature = quoteSectionRef.current.querySelector<HTMLElement>(
          "[data-quote-signature]",
        );

        if (words.length > 0) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: quoteSectionRef.current,
              start: "top 84%",
              end: "bottom 58%",
              scrub: 0.5,
            },
          });

          tl.fromTo(
            words,
            { opacity: 0, filter: "blur(6px)", y: 8 },
            {
              opacity: 1,
              filter: "blur(0px)",
              y: 0,
              stagger: 0.06,
              duration: 0.55,
              ease: "power2.out",
            },
          );

          if (signature) {
            tl.fromTo(
              signature,
              { opacity: 0, y: 10 },
              { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" },
              "-=0.15",
            );
          }
        }
      }
    }, root);

    requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => ctx.revert();
  }, [quoteWords]);

  const reachLinks = [
    {
      id: "whatsapp",
      label: about.whatsappLabel,
      value: site.whatsappDisplay,
      href: site.whatsappHref,
      external: true,
    },
    {
      id: "instagram",
      label: about.instagramLabel,
      value: site.instagramHandle,
      href: site.instagram,
      external: true,
    },
    {
      id: "email",
      label: about.emailLabel,
      value: site.email,
      href: `mailto:${site.email}`,
      external: false,
    },
  ] as const;

  return (
    <article
      ref={rootRef}
      style={{ backgroundColor: "var(--faq-section-bg)" }}
      className="relative w-full text-ink"
    >
      {/* ACT 1 + ACT 2 Wrapper: Sticky Blush Hero covered smoothly by rising Dusty-Rose Curtain */}
      <div className="relative">
        {/* ACT 1: Sticky Full-Viewport Blush Hero */}
        <section
          data-testid="artist-page-hero"
          aria-label={spot.artistName}
          className="sticky top-[var(--nav-height)] z-10 flex min-h-[calc(100dvh-var(--nav-height))] flex-col items-center justify-end overflow-hidden px-[var(--gutter)] pt-10 md:pt-14"
        >
          <p className="text-center font-serif text-sm uppercase italic tracking-[0.14em] text-ink/85 md:text-base">
            {spot.specialties.map((item, idx) => (
              <React.Fragment key={item}>
                {idx > 0 ? (
                  <span className="mx-2.5 opacity-60">&middot;</span>
                ) : null}
                <span>{item}</span>
              </React.Fragment>
            ))}
          </p>

          <h1 className="relative z-10 mt-3 text-center font-serif text-[clamp(3.2rem,1.4rem+9vw,11.6rem)] font-normal uppercase leading-[0.86] tracking-[-0.025em] text-accent select-none md:mt-4">
            {spot.artistName}
          </h1>

          <div className="relative z-20 -mt-8 flex justify-center sm:-mt-14 md:-mt-20 lg:-mt-28">
            <div className="pointer-events-none relative aspect-[1080/1093] w-[min(86vw,360px)] shrink-0 translate-x-[5%] select-none sm:w-[440px] md:w-[540px] lg:w-[clamp(520px,36vw,740px)]">
              <Image
                src="/images/profile.png"
                alt={spot.portraitAlt}
                fill
                priority
                sizes="(max-width: 640px) 360px, (max-width: 1024px) 540px, 38vw"
                className="object-contain object-bottom drop-shadow-[0_18px_32px_rgba(45,10,20,0.18)]"
              />
            </div>
          </div>
        </section>

        {/* ACT 2: Rising Dusty-Rose ABOUT THE ARTIST Curtain Card */}
        <section
          data-testid="artist-about-curtain"
          aria-label={about.aboutCurtainLabel}
          style={{
            background:
              "linear-gradient(to bottom, transparent 0%, transparent 48%, var(--faq-section-bg) 48%, var(--faq-section-bg) 100%)",
          }}
          className="relative z-20 pb-12 pt-2 md:pb-16"
        >
          <div className="mx-auto w-full max-w-[var(--container-editorial)] px-[var(--gutter-card)]">
            <div
              ref={curtainRef}
              className="flex flex-col items-center justify-center rounded-[24px] bg-artist-pink px-6 py-20 text-center text-artist-pink-fg shadow-2xl md:px-14 md:py-28 lg:min-h-[68dvh] lg:py-36"
            >
              <div className="inline-flex items-center gap-4 text-artist-pink-fg">
                <FlourishOrnament />
                <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-artist-pink-fg sm:text-xs">
                  {about.aboutCurtainLabel}
                </h2>
                <FlourishOrnament flip />
              </div>

              <p className="mt-8 max-w-[34ch] font-serif text-[clamp(1.4rem,1.05rem+1.65vw,2.75rem)] font-normal leading-[1.34] tracking-[-0.015em] text-artist-pink-fg md:mt-10">
                {about.artistBio}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* ACT 3: Scroll-Scrubbed Word-by-Word Blur-to-Sharp Quote */}
      <section
        ref={quoteSectionRef}
        data-testid="artist-scroll-quote"
        aria-label={spot.artistName}
        style={{ backgroundColor: "var(--faq-section-bg)" }}
        className="relative z-20 px-[var(--gutter)] py-24 md:py-36 lg:py-44"
      >
        <div className="mx-auto max-w-[min(92vw,1480px)] text-center">
          <blockquote className="mx-auto max-w-[24ch] font-serif text-[clamp(1.85rem,1.1rem+3.1vw,4.2rem)] font-normal leading-[1.15] tracking-[-0.02em] text-ink">
            {quoteWords.map((word, idx) => (
              <React.Fragment key={`${word}-${idx}`}>
                <span
                  data-quote-word
                  className="inline-block will-change-[opacity,filter,transform]"
                >
                  {word}
                </span>
                {idx < quoteWords.length - 1 ? " " : null}
              </React.Fragment>
            ))}
          </blockquote>

          <div
            data-quote-signature
            className="mt-10 inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-muted md:mt-14"
          >
            <span aria-hidden="true" className="h-px w-8 bg-accent" />
            <span>{spot.artistName}</span>
          </div>
        </div>
      </section>

      {/* ACT 4: Minimalist "Reach Me" Contact Section (Strictly 3 Direct Links) */}
      <section
        data-testid="artist-reach-me"
        aria-labelledby="reach-me-heading"
        style={{ backgroundColor: "var(--faq-section-bg)" }}
        className="relative z-20 border-t border-hairline"
      >
        <div className="shell-editorial py-20 md:py-28 lg:py-36">
          <h2
            id="reach-me-heading"
            className="font-serif text-[clamp(3rem,1.4rem+6vw,6.8rem)] font-normal italic leading-[0.9] tracking-[-0.03em] text-accent"
          >
            {about.reachMeHeading}
          </h2>

          <ul className="mt-10 divide-y divide-hairline border-y border-hairline lg:ml-auto lg:mt-6 lg:w-[56%]">
            {reachLinks.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  className="group flex min-h-[76px] flex-wrap items-center justify-between gap-4 py-5 transition-colors duration-200 hover:text-accent sm:py-6"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted transition-colors group-hover:text-accent">
                    {item.label}
                  </span>

                  <span className="inline-flex items-center gap-3 font-serif text-[clamp(1.25rem,1rem+1vw,2rem)] font-normal tracking-[-0.015em] text-ink transition-colors group-hover:text-accent">
                    <span>{item.value}</span>
                    <ArrowUpRight
                      size={20}
                      aria-hidden="true"
                      className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </article>
  );
}
