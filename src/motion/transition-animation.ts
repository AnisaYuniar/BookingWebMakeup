import { gsap } from "gsap";
import { nichaNStrokePath } from "./n-silhouette";
import { setupMotion } from "./setup";

export function createTransitionAnimation(root: HTMLElement) {
  setupMotion();
  const glyph = root.querySelector<SVGPathElement>("[data-transition-n]")!;
  const pigment = root.querySelector<SVGRectElement>("[data-transition-pigment]")!;
  const label = root.querySelector<HTMLElement>("[data-transition-label]")!;
  const context = gsap.context(() => {}, root);
  let timeline: gsap.core.Timeline | undefined;
  let fullStroke = 10000;
  let currentLabel = "";
  let length = 0;
  const brush = { offset: 0, thickness: 1 };
  const hairline = 1.5;
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let colorForWidth: (width: number) => string = () => "var(--bg-ethos)";

  const refreshColors = () => {
    const colors = getComputedStyle(root);
    const background = colors.getPropertyValue("--bg-ethos").trim();
    const ink = document.documentElement.dataset.theme === "dark" ? colors.getPropertyValue("--accent-primary").trim() : background;
    colorForWidth = gsap.utils.interpolate(ink, background);
  };

  const renderBrush = () => {
    glyph.setAttribute("stroke-width", String(hairline + brush.thickness * (fullStroke - hairline)));
    glyph.setAttribute("stroke-dashoffset", String(brush.offset * length));
    pigment.setAttribute("fill", colorForWidth(Math.min(1, brush.thickness * 8)));
  };

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    glyph.setAttribute("d", nichaNStrokePath(width, height));
    length = glyph.getTotalLength();
    glyph.setAttribute("stroke-dasharray", `${length} ${length}`);
    fullStroke = Math.ceil(Math.hypot(width, height) * 2);
    refreshColors();
    renderBrush();
  };
  resize();
  window.addEventListener("resize", resize);

  const play = (build: (animation: gsap.core.Timeline) => void) => new Promise<void>((resolve) => {
    timeline?.kill();
    context.add(() => {
      timeline = gsap.timeline({ onUpdate: renderBrush, onComplete: () => { renderBrush(); resolve(); }, onInterrupt: resolve });
      build(timeline);
    });
  });

  const title = (text: string) => {
    if (text === currentLabel && getComputedStyle(label).opacity === "1") return Promise.resolve();
    currentLabel = text;
    label.textContent = text;
    return play((animation) => {
      animation.fromTo(label, { yPercent: reduced() ? 0 : 25, opacity: 0 }, {
        yPercent: 0, opacity: text ? 1 : 0, duration: reduced() ? 0.12 : 0.35, ease: "power3.out",
      });
    });
  };

  return {
    cover(text: string, initial = false) {
      currentLabel = text;
      label.textContent = text;
      const alreadyCovered = initial || reduced();
      refreshColors();
      // Reset the brush before making the overlay visible; never flash a complete N.
      brush.offset = alreadyCovered ? 0 : 1;
      brush.thickness = alreadyCovered ? 1 : 0;
      renderBrush();
      return play((animation) => {
        animation.set(root, { autoAlpha: 1 });
        if (alreadyCovered) {
          if (reduced()) animation.fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.12 });
          animation.fromTo(label, { opacity: 0, yPercent: reduced() ? 0 : 25 }, {
            opacity: text ? 1 : 0, yPercent: 0, duration: reduced() ? 0.12 : 0.35, ease: "power3.out",
          }, 0);
        } else {
          animation.set(label, { opacity: 0, yPercent: 25 })
            .to(brush, { offset: 0, duration: 0.7, ease: "power1.inOut" }, 0)
            .to(brush, { thickness: 1, duration: 0.55, ease: "sweep" }, 0.65)
            .to(label, { opacity: text ? 1 : 0, yPercent: 0, duration: 0.4, ease: "power3.out" }, 1.02);
        }
      });
    },
    title,
    reveal() {
      return play((animation) => {
        if (reduced() || brush.offset > 0.001 || brush.thickness < 0.99) {
          // A fast failed login may interrupt the writing before the screen is covered.
          animation.to(root, { autoAlpha: 0, duration: reduced() ? 0.12 : 0.18 });
        }
        else animation.to(label, { opacity: 0, yPercent: -25, duration: 0.2, ease: "power2.in" }, 0)
          .to(brush, { thickness: 0.012, duration: 0.52, ease: "sweep" }, 0)
          .to(brush, { offset: -1, duration: 0.53, ease: "power2.inOut" }, 0.27)
          .to(brush, { thickness: 0, duration: 0.28, ease: "power1.in" }, 0.52)
          .set(root, { autoAlpha: 0 });
      });
    },
    reset() {
      timeline?.kill();
      context.add(() => { gsap.set(root, { autoAlpha: 0 }); });
    },
    dispose() {
      timeline?.kill();
      window.removeEventListener("resize", resize);
      context.revert();
    },
  };
}
