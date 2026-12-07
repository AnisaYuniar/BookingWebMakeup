"use client";

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ease, setLoaderExit, setLoaderFormat, setTransition } from "@/engine";

let configured = false;

export function setupMotion() {
  if (configured) return;
  configured = true;

  gsap.registerPlugin(CustomEase);
  CustomEase.create("sweep", "0.77, 0, 0.175, 1");

  setLoaderFormat((p) => `${Math.round(p)}%`);

  setLoaderExit((root) =>
    gsap
      .timeline()
      .to(root.querySelectorAll("[data-loader-out]"), {
        yPercent: -115,
        duration: 0.55,
        ease: ease.sweep,
        stagger: 0.04,
      })
      .to(
        root,
        {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: 0.72,
          ease: ease.sweep,
        },
        "-=0.28",
      ),
  );

  setTransition({
    leave: (curtain) =>
      gsap
        .timeline()
        .set(curtain, { autoAlpha: 1 })
        .fromTo(
          curtain.querySelector(".curtain__panel"),
          { yPercent: 100 },
          { yPercent: 0, duration: 0.62, ease: ease.sweep },
        ),
    enter: (curtain) =>
      gsap
        .timeline()
        .to(curtain.querySelector(".curtain__panel"), {
          yPercent: -100,
          duration: 0.72,
          ease: ease.sweep,
        })
        .set(curtain, { autoAlpha: 0 }),
  });
}
