import { gsap } from "gsap";
import { isTouch, prefersReducedMotion } from "./env";

export function initMagnetic(root: ParentNode = document) {
  if (isTouch() || prefersReducedMotion()) return;
  const disposers: (() => void)[] = [];
  root.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
    const strength = parseFloat(el.dataset.magnetic || "0.3");
    const x = gsap.quickTo(el, "x", { duration: 0.55, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 0.55, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - (r.left + r.width / 2)) * strength);
      y((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const onLeave = () => {
      x(0);
      y(0);
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    disposers.push(() => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    });
  });
  return () => disposers.forEach((dispose) => dispose());
}

export function initCursor() {
  if (isTouch() || prefersReducedMotion()) return;
  const follower = document.getElementById("cursor");
  if (!follower) return;

  const label = follower.querySelector<HTMLElement>("[data-cursor-label]");
  const x = gsap.quickTo(follower, "x", { duration: 0.42, ease: "power3.out" });
  const y = gsap.quickTo(follower, "y", { duration: 0.42, ease: "power3.out" });

  const onMove = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor]");
      const text = target?.dataset.cursor || "";
      follower?.classList.toggle("is-active", Boolean(text));
      if (label && label.textContent !== text) label.textContent = text;
    };
  const onLeave = () => follower.classList.remove("is-active");
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  follower.classList.add("is-ready");
  return () => {
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeave);
    x.tween.kill();
    y.tween.kill();
    follower.classList.remove("is-ready", "is-active");
  };
}
