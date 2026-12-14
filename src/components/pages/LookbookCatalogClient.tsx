"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "@/components/transitions/TransitionLink";
import { usePageTransition } from "@/components/transitions/context";
import gsap from "gsap";
import { ArrowLeft, ArrowRight, CaretDown, X } from "@phosphor-icons/react";
import { lookbookItems, type LookbookItemData } from "@/data/lookbook";
import { servicePackages, type PackageCategory } from "@/data/packages";
import { formatDuration, formatIdr } from "@/lib/format";
import { useLocale } from "@/lib/i18n/context";
import { useCart } from "@/lib/cart/cart-store";

const CATEGORIES: Array<"ALL" | PackageCategory> = [
  "ALL",
  "REGULAR",
  "SPECIAL_OCCASION",
];

const COL_PARALLAX = [1.0, 0.78, 1.18, 0.88] as const;
const COL_BLEED_OFFSETS = [
  "lg:-mt-28",
  "lg:-mt-48",
  "lg:-mt-16",
  "lg:-mt-36",
] as const;

const CARD_ASPECTS = [
  "aspect-[3/4]",
  "aspect-[4/5]",
  "aspect-[3/4]",
  "aspect-[2/3]",
] as const;

const MAX_PAN_X = 140;
const DRAG_THRESHOLD_PX = 6;

export function LookbookCatalogClient() {
  const { navigate } = usePageTransition();
  const { locale, dict } = useLocale();
  const { addPackage } = useCart();

  const [selected, setSelected] = useState<"ALL" | PackageCategory>("ALL");
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [activeLookId, setActiveLookId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [cursorState, setCursorState] = useState<{
    visible: boolean;
    x: number;
    y: number;
  }>({ visible: false, x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const gridTrackRef = useRef<HTMLDivElement | null>(null);
  const colRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const filterMenuRef = useRef<HTMLDivElement | null>(null);
  const modalCardRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const panStateRef = useRef({
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
    minY: -420,
    maxY: 160,
    driftDir: -1,
    driftPhase: 0,
    pointerDown: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    didDrag: false,
    isDesktopInteractive: false,
    isHoveringCard: false,
    isModalOpen: false,
  });

  const packageById = useMemo(
    () => new Map(servicePackages.map((pkg) => [pkg.id, pkg])),
    [],
  );

  const filtered = useMemo(
    () =>
      selected === "ALL"
        ? lookbookItems
        : lookbookItems.filter((item) => item.styleTag === selected),
    [selected],
  );

  const columns = useMemo(() => {
    const cols: Array<Array<{ item: LookbookItemData; flatIndex: number }>> = [
      [],
      [],
      [],
      [],
    ];
    filtered.forEach((item, flatIndex) => {
      cols[flatIndex % 4].push({ item, flatIndex });
    });
    return cols;
  }, [filtered]);

  const activeIndex = useMemo(
    () =>
      activeLookId
        ? filtered.findIndex((item) => item.id === activeLookId)
        : -1,
    [activeLookId, filtered],
  );

  const activeLook = activeIndex >= 0 ? filtered[activeIndex] : null;
  const activePackage = activeLook
    ? packageById.get(activeLook.packageId) ?? servicePackages[0]
    : null;

  const hoveredLook = useMemo(
    () =>
      hoveredId ? filtered.find((item) => item.id === hoveredId) ?? null : null,
    [filtered, hoveredId],
  );

  const recalcBounds = useCallback(() => {
    const stage = stageRef.current;
    const state = panStateRef.current;
    if (!stage) return;

    const desktop =
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    state.isDesktopInteractive = desktop;

    if (!desktop) {
      state.targetX = 0;
      state.targetY = 0;
      state.currentX = 0;
      state.currentY = 0;
      if (gridTrackRef.current) {
        gridTrackRef.current.style.transform = "";
      }
      colRefs.current.forEach((col) => {
        if (col) col.style.transform = "";
      });
      return;
    }

    const stageHeight = stage.clientHeight;
    let maxScrollNeeded = 0;
    colRefs.current.forEach((col, i) => {
      if (!col) return;
      const overflow = col.scrollHeight - stageHeight + 40;
      if (overflow > 0) {
        const needed = overflow / COL_PARALLAX[i];
        if (needed > maxScrollNeeded) {
          maxScrollNeeded = needed;
        }
      }
    });

    state.minY = -Math.max(140, Math.round(maxScrollNeeded));
    state.maxY = 180;
    state.targetY = Math.max(state.minY, Math.min(state.maxY, state.targetY));
    state.targetX = Math.max(-MAX_PAN_X, Math.min(MAX_PAN_X, state.targetX));
  }, []);

  // Sync hover & modal pause flags into RAF ref
  useEffect(() => {
    panStateRef.current.isHoveringCard = hoveredId !== null;
  }, [hoveredId]);

  useEffect(() => {
    panStateRef.current.isModalOpen = activeLookId !== null;
  }, [activeLookId]);

  // Reset pan smoothly when filter changes
  useEffect(() => {
    const state = panStateRef.current;
    state.targetX = 0;
    state.targetY = 0;
    const raf = window.requestAnimationFrame(() => recalcBounds());
    return () => window.cancelAnimationFrame(raf);
  }, [selected, recalcBounds]);

  // Close inline filter dropdown on outside click or Esc
  useEffect(() => {
    if (!filterMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        filterMenuRef.current &&
        !filterMenuRef.current.contains(event.target as Node)
      ) {
        setFilterMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setFilterMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [filterMenuOpen]);

  // Desktop 2D parallax RAF loop + resize observer + wheel listener
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    recalcBounds();

    const resizeObserver = new ResizeObserver(() => recalcBounds());
    resizeObserver.observe(stage);
    window.addEventListener("resize", recalcBounds);

    const onWheel = (event: WheelEvent) => {
      const state = panStateRef.current;
      if (!state.isDesktopInteractive) return;

      const atTop = state.targetY >= state.maxY - 2 && event.deltaY < 0;
      const atBottom = state.targetY <= state.minY + 2 && event.deltaY > 0;
      if (
        (atTop || atBottom) &&
        Math.abs(event.deltaX) < Math.abs(event.deltaY)
      ) {
        return;
      }

      event.preventDefault();
      state.targetY = Math.max(
        state.minY,
        Math.min(state.maxY, state.targetY - event.deltaY * 0.9),
      );
      if (Math.abs(event.deltaX) > 0) {
        state.targetX = Math.max(
          -MAX_PAN_X,
          Math.min(MAX_PAN_X, state.targetX - event.deltaX * 0.8),
        );
      }
    };

    stage.addEventListener("wheel", onWheel, { passive: false });

    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(8, now - lastTime));
      lastTime = now;
      const state = panStateRef.current;

      if (state.isDesktopInteractive) {
        const shouldAmbientDrift =
          !state.pointerDown &&
          !state.isHoveringCard &&
          !state.isModalOpen;

        if (shouldAmbientDrift) {
          const speedPxPerMs = 0.032; // ~32px/sec calm museum drift
          state.targetY += state.driftDir * speedPxPerMs * dt;
          if (state.targetY <= state.minY + 8) {
            state.targetY = state.minY + 8;
            state.driftDir = 1;
          } else if (state.targetY >= state.maxY - 8) {
            state.targetY = state.maxY - 8;
            state.driftDir = -1;
          }

          state.driftPhase += dt * 0.00032;
          const gentleX = Math.sin(state.driftPhase) * 34;
          state.targetX += (gentleX - state.targetX) * 0.025;
        }

        state.currentX += (state.targetX - state.currentX) * 0.11;
        state.currentY += (state.targetY - state.currentY) * 0.11;

        if (gridTrackRef.current) {
          gridTrackRef.current.style.transform = `translate3d(${state.currentX.toFixed(2)}px, 0, 0)`;
        }

        colRefs.current.forEach((col, i) => {
          if (!col) return;
          const colY = state.currentY * COL_PARALLAX[i];
          col.style.transform = `translate3d(0, ${colY.toFixed(2)}px, 0)`;
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", recalcBounds);
      stage.removeEventListener("wheel", onWheel);
    };
  }, [recalcBounds]);

  // Modal lifecycle: GSAP entrance, body lock, focus, Esc & Arrow navigation
  useEffect(() => {
    if (!activeLook) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!prefersReduced && modalCardRef.current) {
      gsap.fromTo(
        modalCardRef.current,
        { opacity: 0, scale: 0.96, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: "power3.out" },
      );
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setActiveLookId(null);
      } else if (event.key === "ArrowRight" && filtered.length > 1) {
        event.preventDefault();
        const nextIdx = (activeIndex + 1) % filtered.length;
        setActiveLookId(filtered[nextIdx].id);
      } else if (event.key === "ArrowLeft" && filtered.length > 1) {
        event.preventDefault();
        const prevIdx = (activeIndex - 1 + filtered.length) % filtered.length;
        setActiveLookId(filtered[prevIdx].id);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [activeLook, activeIndex, filtered]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = panStateRef.current;
    if (!state.isDesktopInteractive || event.button !== 0) return;

    // Ignore drags starting on bottom overlay interactive controls
    if ((event.target as HTMLElement).closest("[data-gallery-overlay-control]")) {
      return;
    }

    state.pointerDown = true;
    state.pointerId = event.pointerId;
    state.startX = event.clientX;
    state.startY = event.clientY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.didDrag = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = panStateRef.current;
    if (stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const overOverlay = Boolean(
        (event.target as HTMLElement).closest("[data-gallery-overlay-control]"),
      );
      setCursorState({
        visible: state.isDesktopInteractive && !overOverlay,
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    }

    if (!state.isDesktopInteractive || !state.pointerDown) return;

    const totalDx = event.clientX - state.startX;
    const totalDy = event.clientY - state.startY;
    if (!state.didDrag && Math.hypot(totalDx, totalDy) >= DRAG_THRESHOLD_PX) {
      state.didDrag = true;
      setIsDragging(true);
    }

    if (state.didDrag) {
      const stepX = event.clientX - state.lastX;
      const stepY = event.clientY - state.lastY;
      state.targetX = Math.max(
        -MAX_PAN_X,
        Math.min(MAX_PAN_X, state.targetX + stepX * 1.15),
      );
      state.targetY = Math.max(
        state.minY,
        Math.min(state.maxY, state.targetY + stepY * 1.15),
      );
    }

    state.lastX = event.clientX;
    state.lastY = event.clientY;
  };

  const handlePointerUpOrCancel = () => {
    const state = panStateRef.current;
    if (!state.pointerDown) return;
    state.pointerDown = false;
    state.pointerId = -1;
    if (isDragging) {
      setIsDragging(false);
    }
    window.setTimeout(() => {
      state.didDrag = false;
    }, 60);
  };

  const handleCardClick = (lookId: string) => {
    if (panStateRef.current.didDrag) return;
    setActiveLookId(lookId);
  };

  const handleStepLook = (delta: number) => {
    if (filtered.length <= 1 || activeIndex < 0) return;
    const nextIdx = (activeIndex + delta + filtered.length) % filtered.length;
    setActiveLookId(filtered[nextIdx].id);
  };

  const handleBookPackage = () => {
    if (!activePackage) return;
    addPackage(activePackage.id, false);
    setActiveLookId(null);
    void navigate("/book#schedule");
  };

  const activeFilterDisplay =
    selected === "ALL"
      ? locale === "id"
        ? "semua paket"
        : "every package"
      : dict.categories[selected];

  return (
    <section
      aria-label={dict.lookbookSection.heading}
      className="relative w-full bg-ground"
    >
      {/* Full-bleed viewport-filling 2D parallax canvas starting immediately under CornerNav */}
      <div
        ref={stageRef}
        data-gallery-stage
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onPointerLeave={() => {
          handlePointerUpOrCancel();
          setHoveredId(null);
          setCursorState((prev) => ({ ...prev, visible: false }));
        }}
        className={`relative w-full overflow-visible lg:-mt-[var(--nav-height)] lg:h-dvh lg:min-h-[640px] lg:overflow-clip lg:select-none ${
          isDragging ? "lg:cursor-grabbing" : "lg:cursor-grab"
        }`}
      >
        {/* Edge-to-edge 4-column panoramic masonry track bleeding subtly beyond left/right/top/bottom */}
        <div
          ref={gridTrackRef}
          className="grid grid-cols-2 gap-2.5 px-2.5 pt-2.5 pb-8 will-change-transform lg:-mx-[5vw] lg:w-[110vw] lg:grid-cols-4 lg:gap-4 lg:px-0 lg:py-0"
        >
          {columns.map((colItems, colIdx) => (
            <div
              key={`col-${colIdx}`}
              ref={(el) => {
                colRefs.current[colIdx] = el;
              }}
              className={`flex flex-col gap-2.5 will-change-transform lg:gap-4 ${
                selected === "ALL" ? COL_BLEED_OFFSETS[colIdx] : "lg:pt-6"
              }`}
            >
              {colItems.map(({ item, flatIndex }) => {
                const title = locale === "id" ? item.titleId : item.titleEn;
                const alt = locale === "id" ? item.imageAltId : item.imageAltEn;
                const num = String(flatIndex + 1).padStart(2, "0");
                const isHovered = hoveredId === item.id;
                const isDimmed = hoveredId !== null && !isHovered;
                const aspectClass =
                  colIdx === 3
                    ? "aspect-[2/3]"
                    : CARD_ASPECTS[(flatIndex + colIdx) % 3];

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-gallery-card={item.slug}
                    onClick={() => handleCardClick(item.id)}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onMouseLeave={() =>
                      setHoveredId((prev) => (prev === item.id ? null : prev))
                    }
                    className={`group relative block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent transition-[opacity,filter,transform] duration-300 ease-out ${
                      isDimmed
                        ? "lg:opacity-45 lg:brightness-[0.8]"
                        : isHovered
                          ? "lg:z-10 lg:scale-[1.012] lg:opacity-100"
                          : "opacity-100"
                    }`}
                  >
                    <div
                      className={`relative w-full overflow-hidden rounded-xl bg-surface ring-1 ring-ink/10 ${aspectClass}`}
                    >
                      <Image
                        src={item.imageUrl}
                        alt={alt}
                        fill
                        draggable={false}
                        sizes="(max-width: 1023px) 48vw, 28vw"
                        className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                      />
                    </div>

                    {/* Compact label on mobile; screen-reader accessible name on desktop */}
                    <div className="mt-1.5 flex items-baseline justify-between gap-2 px-0.5 lg:sr-only">
                      <span className="truncate text-xs font-medium text-ink">
                        {title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted">
                        {num}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Desktop floating hover / drag cursor pill */}
        {cursorState.visible && (isDragging || hoveredLook) ? (
          <div
            aria-hidden="true"
            style={{
              transform: `translate3d(${cursorState.x + 18}px, ${cursorState.y + 14}px, 0)`,
            }}
            className="pointer-events-none absolute left-0 top-0 z-30 hidden items-center gap-2.5 rounded-full bg-ethos px-4 py-2 text-xs text-ethos-fg shadow-xl ring-1 ring-ethos-fg/20 lg:inline-flex"
          >
            {isDragging ? (
              <span className="font-mono uppercase tracking-[0.16em]">
                {dict.lookbookSection.dragCursor}
              </span>
            ) : hoveredLook ? (
              <>
                <span className="max-w-[200px] truncate font-medium">
                  {locale === "id" ? hoveredLook.titleId : hoveredLook.titleEn}
                </span>
                <span className="h-3 w-px bg-ethos-fg/35" />
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-ethos-fg/85">
                  {dict.lookbookSection.hoverLabel}
                </span>
              </>
            ) : null}
          </div>
        ) : null}

        {/* Floating bottom editorial overlay bar (matches Sonder full-bleed layout) */}
        <div
          data-gallery-overlay-control
          className="pointer-events-none sticky bottom-0 inset-x-0 z-20 flex flex-col gap-3 bg-gradient-to-t from-[#120E0E]/92 via-[#120E0E]/60 to-transparent px-4 pb-16 pt-16 sm:flex-row sm:items-end sm:justify-between sm:px-7 sm:pb-5 sm:pr-44 lg:absolute lg:pb-6 lg:pr-48"
        >
          {/* Left: Single visible H1 with inline serif package filter dropdown */}
          <div ref={filterMenuRef} className="pointer-events-auto relative">
            <h1 className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-serif text-[clamp(1.25rem,1rem+1vw,1.9rem)] font-normal leading-tight tracking-[-0.01em] text-[#F7F2EC]">
              <span>
                {filtered.length}{" "}
                {locale === "id" ? "look untuk" : "looks in"}
              </span>

              <button
                type="button"
                data-gallery-filter-trigger
                aria-expanded={filterMenuOpen}
                aria-haspopup="menu"
                onClick={() => setFilterMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 border-b border-[#F7F2EC]/75 pb-0.5 font-serif text-[#F7F2EC] transition-colors hover:border-[#F7F2EC]"
              >
                <span>{activeFilterDisplay}</span>
                <CaretDown
                  size={15}
                  aria-hidden="true"
                  className={`transition-transform duration-200 ${
                    filterMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <span className="text-[#F7F2EC]/90">
                {locale === "id" ? "oleh Nicha Elara" : "by Nicha Elara"}
              </span>
            </h1>

            {filterMenuOpen ? (
              <div
                role="menu"
                aria-label="Filter kategori lookbook"
                className="absolute bottom-full left-0 mb-3 min-w-[240px] rounded-xl border border-ethos-fg/20 bg-ethos p-1.5 text-ethos-fg shadow-2xl"
              >
                {CATEGORIES.map((cat) => {
                  const active = selected === cat;
                  const label =
                    cat === "ALL"
                      ? dict.lookbookSection.allFilter
                      : dict.categories[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        setSelected(cat);
                        setFilterMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm transition-colors ${
                        active
                          ? "bg-ethos-fg text-ethos font-medium"
                          : "text-ethos-fg hover:bg-ethos-fg/12"
                      }`}
                    >
                      <span>{label}</span>
                      <span className="font-mono text-[11px] tabular-nums opacity-80">
                        {cat === "ALL"
                          ? lookbookItems.length
                          : lookbookItems.filter((i) => i.styleTag === cat)
                              .length}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Right side intentionally left clean so the portrait wall stays unobstructed */}
        </div>
      </div>

      {/* Click-to-Expand Translucent Velvet Lightbox Modal */}
      {activeLook && activePackage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-modal-title"
          data-gallery-modal
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setActiveLookId(null);
            }
          }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ethos/80 text-ethos-fg backdrop-blur-xl"
        >
          <div
            ref={modalCardRef}
            className="grid h-full w-full max-w-[min(92vw,1680px)] grid-cols-1 gap-6 overflow-y-auto px-5 py-6 md:px-10 md:py-8 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] lg:items-center lg:gap-12 lg:overflow-hidden"
          >
            {/* Left: Large editorial portrait */}
            <div className="relative mx-auto w-full max-w-[620px] lg:max-w-none">
              <div className="relative h-[46vh] min-h-[300px] w-full overflow-hidden rounded-2xl bg-black/20 shadow-2xl ring-1 ring-ethos-fg/15 lg:h-[min(84dvh,860px)]">
                <Image
                  src={activeLook.imageUrl}
                  alt={
                    locale === "id"
                      ? activeLook.imageAltId
                      : activeLook.imageAltEn
                  }
                  fill
                  priority
                  sizes="(max-width: 1023px) 92vw, 48vw"
                  className="object-cover object-top"
                />
              </div>
            </div>

            {/* Right: Metadata rows + Booking CTAs */}
            <div className="flex flex-col justify-between gap-7 lg:h-[min(84dvh,860px)] lg:py-2">
              {/* Top utility row */}
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs tabular-nums tracking-[0.18em] text-ethos-fg">
                  {String(activeIndex + 1).padStart(2, "0")} /{" "}
                  {String(filtered.length).padStart(2, "0")}
                </span>

                <div className="flex items-center gap-2">
                  {filtered.length > 1 ? (
                    <>
                      <button
                        type="button"
                        aria-label={
                          locale === "id" ? "Look sebelumnya" : "Previous look"
                        }
                        onClick={() => handleStepLook(-1)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ethos-fg/35 text-ethos-fg transition-colors hover:bg-ethos-fg hover:text-ethos"
                      >
                        <ArrowLeft size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={
                          locale === "id" ? "Look berikutnya" : "Next look"
                        }
                        onClick={() => handleStepLook(1)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ethos-fg/35 text-ethos-fg transition-colors hover:bg-ethos-fg hover:text-ethos"
                      >
                        <ArrowRight size={16} aria-hidden="true" />
                      </button>
                    </>
                  ) : null}

                  <button
                    ref={closeBtnRef}
                    type="button"
                    onClick={() => setActiveLookId(null)}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-ethos-fg/40 px-5 font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg transition-colors hover:bg-ethos-fg hover:text-ethos"
                  >
                    <span>{dict.lookbookSection.closeLabel}</span>
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Center title + 4 structured metadata rows */}
              <div className="space-y-6">
                <div>
                  <h2
                    id="gallery-modal-title"
                    className="font-serif text-[clamp(2rem,1.2rem+2.8vw,4.25rem)] font-normal leading-[1.05] tracking-[-0.02em] text-ethos-fg"
                  >
                    {locale === "id" ? activeLook.titleId : activeLook.titleEn}
                  </h2>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-ethos-fg md:text-base">
                    {locale === "id"
                      ? activeLook.summaryId
                      : activeLook.summaryEn}
                  </p>
                </div>

                <dl className="divide-y divide-ethos-fg/20 border-y border-ethos-fg/20">
                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg">
                      {dict.lookbookSection.artistLabel}
                    </dt>
                    <dd className="flex items-center gap-2.5 text-sm font-medium text-ethos-fg">
                      <span className="relative inline-block h-8 w-8 overflow-hidden rounded-full border border-ethos-fg/35 bg-ethos-fg/10">
                        <Image
                          src="/images/profile.png"
                          alt="Nicha Elara"
                          fill
                          sizes="32px"
                          className="object-cover object-top"
                        />
                      </span>
                      <span>Nicha Elara</span>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg">
                      {dict.lookbookSection.packageLabel}
                    </dt>
                    <dd className="text-right text-sm font-medium text-ethos-fg">
                      {locale === "id"
                        ? activePackage.nameId
                        : activePackage.nameEn}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <dt className="font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg">
                      {dict.lookbookSection.priceLabel}
                    </dt>
                    <dd className="font-mono text-sm font-medium tabular-nums text-ethos-fg">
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
              </div>

              {/* Bottom 2 CTAs */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-modal-book-cta
                  onClick={handleBookPackage}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2.5 rounded-full bg-ethos-fg px-6 font-mono text-xs font-medium uppercase tracking-[0.14em] text-ethos transition-opacity hover:opacity-90 sm:flex-initial"
                >
                  <span>{dict.lookbookSection.bookPackageCta}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>

                <Link
                  href="/packages"
                  onClick={() => setActiveLookId(null)}
                  className="inline-flex h-12 flex-1 items-center justify-center rounded-full border border-ethos-fg/40 px-6 font-mono text-xs uppercase tracking-[0.14em] text-ethos-fg transition-colors hover:bg-ethos-fg/10 sm:flex-initial"
                >
                  {dict.lookbookSection.allPackagesCta}
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
