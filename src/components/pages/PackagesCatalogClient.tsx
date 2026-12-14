"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "@/components/transitions/TransitionLink";
import { ArrowRight, Plus, X } from "@phosphor-icons/react";
import { gsap } from "gsap";
import { servicePackages, type ServicePackageData } from "@/data/packages";
import { formatDuration, formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";

const PACKAGE_PAIR_IMAGES: Record<string, [string, string]> = {
  "pkg-graduation": ["/images/GRADUATION.JPG", "/images/look-morning-grad.jpg"],
  "pkg-wedding-guest": ["/images/Wedding guest.JPG", "/images/look-bridal-silk.jpg"],
  "pkg-gradu-family": ["/images/Gradu Family .JPG", "/images/about-atelier.jpg"],
  "pkg-prom-party": ["/images/Prom_Party.JPG", "/images/look-rosewood-glam.jpg"],
  "pkg-sweet-seventeen": ["/images/Sweet17.JPG", "/images/look-crimson-editorial.jpg"],
  "pkg-engagement-prewed": ["/images/Engagement.JPG", "/images/hero-atelier.jpg"],
  "pkg-addon-hairdo": ["/images/ritual-kit.jpg", "/images/Engagement.JPG"],
  "pkg-addon-softlens": ["/images/ritual-consultation.jpg", "/images/ritual-hygiene.jpg"],
};

function getPairImages(pkg: ServicePackageData): [string, string] {
  return PACKAGE_PAIR_IMAGES[pkg.id] ?? [pkg.imageUrl, "/images/hero-atelier.jpg"];
}

export function PackagesCatalogClient() {
  const { locale, dict } = useLocale();
  const { addPackage, summary, openDrawer } = useCart();

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [activePkgId, setActivePkgId] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const loopStateRef = useRef({
    targetScroll: -76,
    currentScroll: -76,
    rowHeight: 168,
    totalHeight: 168 * servicePackages.length,
    isDesktopLoop: false,
    isModalOpen: false,
    pointerDown: false,
    lastY: 0,
    lastPointerTime: 0,
    dragVelocity: 0,
    didDrag: false,
  });

  const activePackage = useMemo(
    () =>
      activePkgId
        ? servicePackages.find((p) => p.id === activePkgId) ?? null
        : null,
    [activePkgId],
  );

  useEffect(() => {
    loopStateRef.current.isModalOpen = activePkgId !== null;
  }, [activePkgId]);

  const syncLayoutMetrics = useCallback(() => {
    const stage = stageRef.current;
    const state = loopStateRef.current;
    if (!stage) return;

    const desktop =
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    state.isDesktopLoop = desktop;

    if (!desktop) {
      rowRefs.current.forEach((row) => {
        if (!row) return;
        row.style.transform = "";
        row.style.height = "";
      });
      return;
    }

    const stageH = stage.clientHeight || window.innerHeight;
    // Always keep 8 * rowHeight >= 1.48 * stageH so modulo wrap teleports invisibly offscreen
    const rowH = Math.max(154, Math.ceil(stageH / 5.3));
    state.rowHeight = rowH;
    state.totalHeight = rowH * servicePackages.length;

    rowRefs.current.forEach((row) => {
      if (!row) return;
      row.style.height = `${rowH}px`;
    });
  }, []);

  // Desktop limitless vertical modulo smooth scroll (time-normalized exponential damping + drag momentum + keyboard)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    syncLayoutMetrics();

    const resizeObserver = new ResizeObserver(() => syncLayoutMetrics());
    resizeObserver.observe(stage);
    window.addEventListener("resize", syncLayoutMetrics);

    const normalizeWheelDelta = (event: WheelEvent) => {
      let dy = event.deltaY;
      if (event.deltaMode === 1) {
        dy *= 32;
      } else if (event.deltaMode === 2) {
        dy *= (stage.clientHeight || window.innerHeight) * 0.85;
      }
      // Clamp extreme spikes from fast notched wheels for silky glide
      return Math.max(-360, Math.min(360, dy));
    };

    const onWheel = (event: WheelEvent) => {
      const state = loopStateRef.current;
      if (window.location.pathname !== "/packages" || !state.isDesktopLoop || state.isModalOpen) return;
      const target = event.target as HTMLElement | null;
      if (!target || !stage.contains(target)) return;
      if (target?.closest('[role="dialog"]')) return;
      event.preventDefault();
      event.stopPropagation();
      state.targetScroll += normalizeWheelDelta(event) * 1.15;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const state = loopStateRef.current;
      if (window.location.pathname !== "/packages" || !state.isDesktopLoop || state.isModalOpen) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        state.targetScroll += state.rowHeight;
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        state.targetScroll -= state.rowHeight;
      } else if (event.key === "PageDown" || event.key === " ") {
        event.preventDefault();
        state.targetScroll += state.rowHeight * 2.5;
      } else if (event.key === "PageUp") {
        event.preventDefault();
        state.targetScroll -= state.rowHeight * 2.5;
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("keydown", onKeyDown);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const state = loopStateRef.current;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (state.isDesktopLoop) {
        // Apply residual drag momentum smoothly after pointer release
        if (!state.pointerDown && Math.abs(state.dragVelocity) > 0.02) {
          state.targetScroll += state.dragVelocity * dt * 60;
          state.dragVelocity *= Math.exp(-5.5 * dt);
        } else if (!state.pointerDown) {
          state.dragVelocity = 0;
        }

        // Time-normalized Lenis-like exponential smoothing (consistent across 60Hz / 120Hz / 144Hz)
        const smoothFactor = 1 - Math.exp(-6.8 * dt);
        const delta = state.targetScroll - state.currentScroll;
        if (Math.abs(delta) < 0.05) {
          state.currentScroll = state.targetScroll;
        } else {
          state.currentScroll += delta * smoothFactor;
        }
        const { rowHeight, totalHeight } = state;

        rowRefs.current.forEach((row, idx) => {
          if (!row) return;
          const rawY = idx * rowHeight - state.currentScroll;
          const wrappedY =
            ((((rawY + rowHeight) % totalHeight) + totalHeight) % totalHeight) -
            rowHeight;
          row.style.transform = `translate3d(0, ${wrappedY.toFixed(3)}px, 0)`;
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", syncLayoutMetrics);
      window.removeEventListener("wheel", onWheel, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [syncLayoutMetrics]);

  // Modal lifecycle: GSAP entrance, body lock, Esc close
  useEffect(() => {
    if (!activePackage) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    if (
      modalRef.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      gsap.fromTo(
        modalRef.current,
        { opacity: 0, scale: 0.96, y: 16 },
        { opacity: 1, scale: 1, y: 0, duration: 0.4, ease: "power3.out" },
      );
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setActivePkgId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [activePackage]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = loopStateRef.current;
    if (!state.isDesktopLoop || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, a")) return;
    state.pointerDown = true;
    state.lastY = event.clientY;
    state.lastPointerTime = performance.now();
    state.dragVelocity = 0;
    state.didDrag = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = loopStateRef.current;
    if (!state.isDesktopLoop || !state.pointerDown) return;
    const now = performance.now();
    const dy = event.clientY - state.lastY;
    const dtMs = Math.max(8, now - state.lastPointerTime);
    if (Math.abs(dy) >= 4) {
      state.didDrag = true;
    }
    const scrollDelta = -dy * 1.2;
    state.targetScroll += scrollDelta;
    state.dragVelocity = (scrollDelta / dtMs) * 16;
    state.lastY = event.clientY;
    state.lastPointerTime = now;
  };

  const handlePointerUp = () => {
    const state = loopStateRef.current;
    state.pointerDown = false;
    state.dragVelocity = Math.max(-42, Math.min(42, state.dragVelocity * 0.75));
    window.setTimeout(() => {
      state.didDrag = false;
    }, 50);
  };

  return (
    <section
      aria-label={dict.packagesSection.heading}
      style={{ backgroundColor: "var(--faq-section-bg)" }}
      className="relative w-full text-ink"
    >
      <h1 className="sr-only">{dict.packagesSection.heading}</h1>

      {/* Limitless vertical scrolling full-viewport stage (desktop glides under glass nav) */}
      <div
        ref={stageRef}
        data-packages-loop-stage
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full overflow-visible lg:-mt-[var(--nav-height)] lg:h-dvh lg:min-h-[640px] lg:overflow-clip lg:select-none"
      >
        {servicePackages.map((pkg, idx) => {
          const name = locale === "id" ? pkg.nameId : pkg.nameEn;
          const [leftImg, rightImg] = getPairImages(pkg);
          const categoryLabel = dict.categories[pkg.category];
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={pkg.id}
              ref={(el) => {
                rowRefs.current[idx] = el;
              }}
              data-package-loop-row={pkg.slug}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() =>
                setHoveredIdx((prev) => (prev === idx ? null : prev))
              }
              style={{ zIndex: isHovered ? 25 : 5 }}
              className="group relative border-b border-hairline will-change-transform lg:absolute lg:inset-x-0 lg:top-0"
            >
              {/* Full-bleed Velvet Crimson sweep on hover */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-ethos transition-opacity duration-300 ${
                  isHovered ? "opacity-100" : "opacity-0"
                }`}
              />

              {/* Floating dual portrait preview cards on left & right flanks (matches Sonder video) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-[15%] top-1/2 z-20 hidden aspect-[3/4] w-[clamp(148px,11.5vw,210px)] -translate-y-1/2 overflow-hidden rounded-xl bg-surface shadow-2xl ring-1 ring-ethos-fg/20 transition-all duration-350 ease-out lg:block ${
                  isHovered
                    ? "translate-y-[-52%] rotate-[-2.5deg] scale-100 opacity-100"
                    : "translate-y-[-36%] rotate-[-6deg] scale-90 opacity-0"
                }`}
              >
                <Image
                  src={leftImg}
                  alt=""
                  fill
                  sizes="210px"
                  className="object-cover object-top"
                />
              </div>

              <div
                aria-hidden="true"
                className={`pointer-events-none absolute right-[17.5%] top-1/2 z-20 hidden aspect-[3/4] w-[clamp(148px,11.5vw,210px)] -translate-y-1/2 overflow-hidden rounded-xl bg-surface shadow-2xl ring-1 ring-ethos-fg/20 transition-all duration-350 ease-out lg:block ${
                  isHovered
                    ? "translate-y-[-48%] rotate-[2.5deg] scale-100 opacity-100"
                    : "translate-y-[-34%] rotate-[6deg] scale-90 opacity-0"
                }`}
              >
                <Image
                  src={rightImg}
                  alt=""
                  fill
                  sizes="210px"
                  className="object-cover object-top"
                />
              </div>

              {/* Row inner content */}
              <div className="shell-editorial relative z-10 flex h-full min-h-[136px] flex-col justify-between gap-4 py-6 lg:min-h-0 lg:flex-row lg:items-center lg:py-0">
                {/* Left pills: Category + Duration + Buffer */}
                <div
                  className={`flex flex-wrap items-center gap-2 transition-opacity duration-200 lg:w-[24%] ${
                    isHovered ? "lg:opacity-0" : "opacity-100"
                  }`}
                >
                  <span className="rounded-full border border-ink/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                    {categoryLabel}
                  </span>
                  <span className="rounded-full border border-ink/20 px-3 py-1 font-mono text-[10px] tabular-nums uppercase tracking-[0.08em] text-muted">
                    {formatDuration(pkg.durationMinutes, locale)} +{" "}
                    {pkg.bufferMinutes}m
                  </span>
                </div>

                {/* Center monumental serif package title + interactive detail trigger */}
                <div className="flex flex-1 flex-col items-start lg:items-center lg:text-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (loopStateRef.current.didDrag) return;
                      setActivePkgId(pkg.id);
                    }}
                    className={`group/title text-left transition-colors duration-300 lg:text-center ${
                      isHovered ? "text-ethos-fg" : "text-ink"
                    }`}
                  >
                    <h2
                      className={`font-serif text-[clamp(1.85rem,1.2rem+2.8vw,4.15rem)] font-normal uppercase leading-[0.95] tracking-[-0.02em] transition-transform duration-300 ${
                        isHovered ? "scale-[1.02] italic" : ""
                      }`}
                    >
                      {name}
                    </h2>
                    <span
                      className={`mt-2 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-opacity duration-300 ${
                        isHovered
                          ? "text-ethos-fg opacity-100"
                          : "text-muted opacity-85 lg:opacity-0"
                      }`}
                    >
                      <span>
                        {locale === "id" ? "LIHAT DETAIL" : "VIEW DETAILS"}
                      </span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </span>
                  </button>
                </div>

                {/* Right column: Price + quick Add to Cart pill */}
                <div className="flex items-center justify-between gap-4 lg:w-[24%] lg:justify-end">
                  <span
                    className={`font-mono text-base font-medium tabular-nums transition-opacity duration-200 lg:text-lg ${
                      isHovered
                        ? "text-ethos-fg lg:opacity-0"
                        : "text-ink opacity-100"
                    }`}
                  >
                    {formatIdr(pkg.priceIdr)}
                  </span>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      addPackage(pkg.id, true);
                    }}
                    className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-medium transition-colors duration-200 ${
                      isHovered
                        ? "border-ethos-fg bg-ethos-fg text-ethos hover:opacity-90"
                        : "border-ink/25 bg-ground text-ink hover:border-accent hover:bg-accent hover:text-on-accent"
                    }`}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>{dict.cta.addToCart}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* Optional floating active Cart pill only when items exist (zero footer bar) */}
        {summary.itemCount > 0 ? (
          <div className="pointer-events-none fixed bottom-5 left-5 z-30">
            <button
              type="button"
              onClick={openDrawer}
              className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium text-on-accent shadow-lg transition-colors hover:bg-accent-hover"
            >
              <span>
                {dict.cta.openCart} ({summary.itemCount}) &middot;{" "}
                {formatIdr(summary.totalPriceIdr)}
              </span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Translucent Velvet Package Detail Modal on Row Click */}
      {activePackage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="package-modal-title"
          data-package-modal
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setActivePkgId(null);
            }
          }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ethos/82 text-ethos-fg backdrop-blur-xl"
        >
          <div
            ref={modalRef}
            className="grid h-full w-full max-w-[min(92vw,1560px)] grid-cols-1 gap-6 overflow-y-auto px-5 py-6 md:px-10 md:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-12 lg:overflow-hidden"
          >
            <div className="relative mx-auto w-full max-w-[560px] lg:max-w-none">
              <div className="relative h-[42vh] min-h-[280px] w-full overflow-hidden rounded-2xl bg-black/20 shadow-2xl ring-1 ring-ethos-fg/15 lg:h-[min(80dvh,780px)]">
                <Image
                  src={activePackage.imageUrl}
                  alt={
                    locale === "id"
                      ? activePackage.nameId
                      : activePackage.nameEn
                  }
                  fill
                  priority
                  sizes="(max-width: 1023px) 92vw, 45vw"
                  className="object-cover object-top"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between gap-6 lg:h-[min(80dvh,780px)] lg:py-2">
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-ethos-fg">
                  {dict.categories[activePackage.category]}
                </span>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setActivePkgId(null)}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-ethos-fg/40 px-5 font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg transition-colors hover:bg-ethos-fg hover:text-ethos"
                >
                  <span>{dict.lookbookSection.closeLabel}</span>
                  <X size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <h2
                    id="package-modal-title"
                    className="font-serif text-[clamp(2rem,1.2rem+2.8vw,4rem)] font-normal leading-[1.04] tracking-[-0.02em] text-ethos-fg"
                  >
                    {locale === "id"
                      ? activePackage.nameId
                      : activePackage.nameEn}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-ethos-fg md:text-base">
                    {locale === "id"
                      ? activePackage.descriptionId
                      : activePackage.descriptionEn}
                  </p>
                </div>

                <dl className="divide-y divide-ethos-fg/20 border-y border-ethos-fg/20">
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg">
                      {dict.lookbookSection.priceLabel}
                    </dt>
                    <dd className="font-mono text-base font-medium tabular-nums text-ethos-fg">
                      {formatIdr(activePackage.priceIdr)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg">
                      {dict.lookbookSection.durationLabel}
                    </dt>
                    <dd className="font-mono text-sm tabular-nums text-ethos-fg">
                      {formatDuration(activePackage.durationMinutes, locale)} +{" "}
                      {activePackage.bufferMinutes}m
                    </dd>
                  </div>
                </dl>

                <ul className="space-y-2 text-sm text-ethos-fg">
                  {(locale === "id"
                    ? activePackage.includesId
                    : activePackage.includesEn
                  ).map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ethos-fg"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const id = activePackage.id;
                    setActivePkgId(null);
                    addPackage(id, true);
                  }}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ethos-fg px-6 font-mono text-xs font-medium uppercase tracking-[0.14em] text-ethos transition-opacity hover:opacity-90 sm:flex-initial"
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>{dict.cta.addToCart}</span>
                </button>

                <Link
                  href="/book"
                  onClick={() => setActivePkgId(null)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-ethos-fg/40 px-6 font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg transition-colors hover:bg-ethos-fg/10 sm:flex-initial"
                >
                  <span>{dict.cta.proceedBooking}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
