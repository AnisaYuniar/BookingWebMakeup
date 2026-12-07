"use client";

import React, { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ease, isPageReady, onPage, prefersReducedMotion } from "@/engine";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

const durations = { lines: 1.05, words: 0.95, chars: 0.8 } as const;
const staggers = { lines: 0.075, words: 0.032, chars: 0.016 } as const;

type SplitHeadlineProps = {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  mode?: "lines" | "words" | "chars";
  intro?: boolean;
  delay?: number;
};

export function SplitHeadline({
  text,
  as: Tag = "h2",
  className,
  mode = "lines",
  intro = false,
  delay = 0,
}: SplitHeadlineProps) {
  const ref = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      gsap.set(el, { visibility: "visible", clearProps: "clipPath,transform" });
      return;
    }

    let splitInstance: SplitText | null = null;
    let activeTween: gsap.core.Tween | undefined;
    let revealed = false;

    const mountSplit = (waitForTimeline: boolean) => {
      let requested = false;
      splitInstance = SplitText.create(el, {
        type: mode === "lines" ? "lines" : `lines,${mode}`,
        mask: "lines",
        autoSplit: true,
        linesClass: "split-line",
        onSplit(self) {
          gsap.set(el, { visibility: "visible" });
          if (revealed) return;
          const targets =
            mode === "lines" ? self.lines : mode === "words" ? self.words : self.chars;

          activeTween = gsap.from(targets, {
            yPercent: 112,
            rotate: mode === "chars" ? 0 : 1.4,
            duration: durations[mode],
            stagger: staggers[mode],
            ease: ease.out,
            delay,
            paused: waitForTimeline && !requested,
            onComplete: () => {
              revealed = true;
            },
            scrollTrigger: intro
              ? undefined
              : {
                  trigger: el,
                  start: "top 88%",
                  once: true,
                },
          });
          return activeTween;
        },
      });

      return () => {
        requested = true;
        activeTween?.play();
      };
    };

    const cleanupLocal = () => {
      activeTween?.scrollTrigger?.kill();
      activeTween?.kill();
      splitInstance?.revert();
      splitInstance = null;
    };

    if (!isPageReady()) {
      const unsubscribe = onPage(({ intro: pageIntro }) => {
        const play = mountSplit(intro);
        if (intro) {
          pageIntro.add(play, 0);
        }
        return cleanupLocal;
      });
      return () => {
        unsubscribe();
        cleanupLocal();
      };
    }

    // Immediate run (e.g., client locale swap on the active page after load)
    const play = mountSplit(false);
    if (intro) play();

    return cleanupLocal;
  }, [text, mode, intro, delay]);

  return (
    <Tag
      key={text}
      ref={ref as React.Ref<HTMLHeadingElement & HTMLParagraphElement>}
      className={className}
      data-split={mode}
      data-split-managed="true"
      {...(intro ? { "data-intro": "" } : {})}
    >
      {text}
    </Tag>
  );
}
