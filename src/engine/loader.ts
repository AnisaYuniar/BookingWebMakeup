import { gsap } from "gsap";
import { ease, prefersReducedMotion } from "./env";

let format = (p: number) => String(Math.round(p)).padStart(3, "0");
export const setLoaderFormat = (fn: (p: number) => string) => {
  format = fn;
};

let exit: ((root: HTMLElement) => gsap.core.Timeline) | null = null;
export const setLoaderExit = (fn: (root: HTMLElement) => gsap.core.Timeline) => {
  exit = fn;
};

const MIN = 0.65;
const MAX = 1.6;

function criticalAssets(): Promise<unknown>[] {
  const imgs = [
    ...document.querySelectorAll<HTMLImageElement>(
      "img[data-critical], [data-intro] img",
    ),
  ];
  return [
    document.fonts.ready,
    ...imgs.map((img) =>
      img.complete ? Promise.resolve() : img.decode().catch(() => {}),
    ),
  ];
}

const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

function finish(root: HTMLElement) {
  root.hidden = true;
  document.documentElement.classList.add("is-loaded");
}

export async function runLoader(): Promise<void> {
  const root = document.getElementById("loader");
  if (!root) {
    document.documentElement.classList.add("is-loaded");
    return;
  }

  if (prefersReducedMotion()) {
    await Promise.race([Promise.all(criticalAssets()), wait(MAX)]);
    await gsap.to(root, { autoAlpha: 0, duration: 0.25 });
    return finish(root);
  }

  const count = root.querySelector<HTMLElement>("[data-loader-count]");
  const bar = root.querySelector<HTMLElement>("[data-loader-bar]");
  const tasks = criticalAssets();
  let done = 0;
  const shown = { v: 0 };
  const target = { v: 0 };

  tasks.forEach((task) =>
    task.then(() => {
      done += 1;
      target.v = (done / tasks.length) * 100;
    }),
  );

  const start = performance.now();

  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = (performance.now() - start) / 1000;
      const timeCap = Math.min(100, (elapsed / MIN) * 100);
      const goal = elapsed > MAX ? 100 : Math.min(target.v, timeCap);
      shown.v += (goal - shown.v) * 0.16;
      if (goal === 100 && shown.v > 99.4) shown.v = 100;
      if (count) count.textContent = format(shown.v);
      if (bar) bar.style.transform = `scaleX(${shown.v / 100})`;
      if (shown.v === 100) {
        gsap.ticker.remove(tick);
        resolve();
      }
    };
    gsap.ticker.add(tick);
  });

  if (exit) {
    await exit(root);
    return finish(root);
  }

  await gsap
    .timeline()
    .to(root.querySelectorAll("[data-loader-out]"), {
      yPercent: -110,
      duration: 0.55,
      ease: ease.inOut,
      stagger: 0.04,
    })
    .to(
      root,
      {
        clipPath: "inset(0% 0% 100% 0%)",
        duration: 0.75,
        ease: ease.inOut,
      },
      "-=0.25",
    );

  finish(root);
}
