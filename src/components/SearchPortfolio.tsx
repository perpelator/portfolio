"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  DEFAULT_QUERY,
  RESULT_TABS,
  filterResults,
  type ResultCategory,
} from "@/data/portfolio";
import { EasterEggStage } from "@/components/EasterEggStage";
import { KnowledgePanel } from "@/components/KnowledgePanel";
import { PeopleAlsoAsk } from "@/components/PeopleAlsoAsk";
import { SearchBar } from "@/components/SearchBar";
import { SearchResultsList } from "@/components/SearchResultsList";
import { SplashBackdrop } from "@/components/SplashBackdrop";

export const SCROLL_RANGE = 520;
export const MOBILE_SCROLL_RANGE = 280;
export const PROGRAMMATIC_SCROLL_DURATION_MS = 1050;
export const PROGRAMMATIC_RETURN_DURATION_MS = 850;
export const MOBILE_PROGRAMMATIC_SCROLL_DURATION_MS = 600;
export const MOBILE_PROGRAMMATIC_RETURN_DURATION_MS = 480;
const INTERACTIVE_THRESHOLD_RATIO = 0.673;
const AUTOCOMPLETE_THRESHOLD_RATIO = 0.962;
const MIN_PROGRAMMATIC_DURATION_MS = 220;
const MAX_PROGRAMMATIC_DURATION_MS = 1400;

function isDesktopViewport(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(min-width: 640px)").matches
  );
}

function getScrollRange(): number {
  return isDesktopViewport() ? SCROLL_RANGE : MOBILE_SCROLL_RANGE;
}
const CANCEL_SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  " ",
  "Home",
  "End",
]);

export function SearchPortfolio() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [activeCategory, setActiveCategory] = useState<ResultCategory>("all");
  const [isFocused, setIsFocused] = useState(false);
  const [resultsInteractive, setResultsInteractive] = useState(false);
  const [autocompleteReady, setAutocompleteReady] = useState(false);
  const [isRolling, setIsRolling] = useState(false);

  const mainRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const tabRefs = useRef<Partial<Record<ResultCategory, HTMLButtonElement | null>>>({});
  const indicatorInitializedRef = useRef(false);
  const isFocusedRef = useRef(isFocused);
  const interactiveRef = useRef(resultsInteractive);
  const autocompleteRef = useRef(autocompleteReady);
  const animRafRef = useRef<number | null>(null);
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    animated: boolean;
  } | null>(null);

  isFocusedRef.current = isFocused;
  interactiveRef.current = resultsInteractive;
  autocompleteRef.current = autocompleteReady;

  const { items, isFiltered, timing, tokens, easterEgg } = useMemo(
    () => filterResults(query, activeCategory),
    [query, activeCategory]
  );

  const triggerBarrelRoll = useCallback(() => {
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    setIsRolling(false);
    window.requestAnimationFrame(() => {
      setIsRolling(true);
    });
  }, []);

  const cancelProgrammaticScroll = useCallback(() => {
    if (animRafRef.current !== null) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  const animateScrollTo = useCallback(
    (targetY: number) => {
      cancelProgrammaticScroll();

      const maxScrollY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const clampedTarget = Math.max(0, Math.min(maxScrollY, targetY));
      const startY = window.scrollY;
      const distance = Math.abs(clampedTarget - startY);

      if (distance < 1) return;

      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        window.scrollTo({ top: clampedTarget, behavior: "instant" });
        return;
      }

      const range = getScrollRange();
      const desktop = isDesktopViewport();
      const forwardMs = desktop
        ? PROGRAMMATIC_SCROLL_DURATION_MS
        : MOBILE_PROGRAMMATIC_SCROLL_DURATION_MS;
      const returnMs = desktop
        ? PROGRAMMATIC_RETURN_DURATION_MS
        : MOBILE_PROGRAMMATIC_RETURN_DURATION_MS;
      const baseMs = clampedTarget > startY ? forwardMs : returnMs;
      const duration = Math.round(
        Math.min(
          MAX_PROGRAMMATIC_DURATION_MS,
          Math.max(
            MIN_PROGRAMMATIC_DURATION_MS,
            baseMs * (distance / range)
          )
        )
      );

      let startTime: number | null = null;

      // Linear progression (u -> u) so the 21-stop CSS smootherstep keyframes
      // drive the exact slow -> fast -> slow S-curve without double-easing.
      const step = (now: number) => {
        if (startTime === null) {
          startTime = now;
        }
        const elapsed = now - startTime;
        const u = Math.min(1, elapsed / duration);

        if (u >= 1) {
          window.scrollTo({ top: clampedTarget, behavior: "instant" });
          animRafRef.current = null;
          return;
        }

        const nextY = startY + (clampedTarget - startY) * u;
        window.scrollTo({ top: nextY, behavior: "instant" });
        animRafRef.current = window.requestAnimationFrame(step);
      };

      animRafRef.current = window.requestAnimationFrame(step);
    },
    [cancelProgrammaticScroll]
  );

  const scrollToResults = useCallback(() => {
    inputRef.current?.blur();
    const range = getScrollRange();
    if (window.scrollY < range) {
      animateScrollTo(range);
    }
  }, [animateScrollTo]);

  const scrollToSplash = useCallback(() => {
    inputRef.current?.blur();
    if (window.scrollY > 0) {
      animateScrollTo(0);
    }
  }, [animateScrollTo]);

  const handleFocusChange = useCallback(
    (focused: boolean) => {
      setIsFocused(focused);
      if (focused) {
        if (!isDesktopViewport()) {
          setQuery((prev) =>
            prev.trim().toUpperCase() === DEFAULT_QUERY ? "" : prev
          );
          const range = getScrollRange();
          if (window.scrollY < range) {
            cancelProgrammaticScroll();
            window.scrollTo({ top: range, behavior: "instant" });
          }
        }
      } else {
        setQuery((prev) => (prev.trim() ? prev : DEFAULT_QUERY));
      }
    },
    [cancelProgrammaticScroll]
  );

  useEffect(() => {
    if (easterEgg === "barrel-roll") {
      triggerBarrelRoll();
    }
  }, [easterEgg, triggerBarrelRoll]);

  useEffect(() => {
    const supportsNativeSDA =
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timeline: scroll()") &&
      CSS.supports("animation-range: 0px 100px");

    let rafId: number | null = null;

    const syncScroll = () => {
      rafId = null;
      const y = window.scrollY;
      const range = getScrollRange();

      if (!supportsNativeSDA && mainRef.current) {
        const t = Math.max(0, Math.min(1, y / range));
        const s = t * t * t * (t * (t * 6 - 15) + 10);
        const xProgress = s * s;
        const yProgress = 2 * s - s * s;
        const maxScrollY = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const docP = maxScrollY > 0 ? Math.max(0, Math.min(1, y / maxScrollY)) : 0;
        const parallaxP = Math.max(0, Math.min(1, y / 1560));
        mainRef.current.style.setProperty("--scroll-p", t.toFixed(4));
        mainRef.current.style.setProperty("--scroll-s", s.toFixed(4));
        mainRef.current.style.setProperty("--scroll-x", xProgress.toFixed(4));
        mainRef.current.style.setProperty("--scroll-y", yProgress.toFixed(4));
        mainRef.current.style.setProperty("--scroll-doc-p", docP.toFixed(4));
        mainRef.current.style.setProperty("--scroll-parallax-p", parallaxP.toFixed(4));
      }

      const interactiveThreshold = Math.round(range * INTERACTIVE_THRESHOLD_RATIO);
      const autocompleteThreshold = Math.round(range * AUTOCOMPLETE_THRESHOLD_RATIO);

      const nextInteractive = y >= interactiveThreshold;
      if (nextInteractive !== interactiveRef.current) {
        interactiveRef.current = nextInteractive;
        setResultsInteractive(nextInteractive);
      }

      const nextAuto = y >= autocompleteThreshold;
      if (nextAuto !== autocompleteRef.current) {
        autocompleteRef.current = nextAuto;
        setAutocompleteReady(nextAuto);
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(syncScroll);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('[role="tablist"]')) return;
      cancelProgrammaticScroll();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditableTarget =
        isFocusedRef.current ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      const range = getScrollRange();

      // Cmd+K / Ctrl+K shortcut (works even while focused)
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        if (window.scrollY > range) {
          animateScrollTo(range);
        }
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.select();
        return;
      }

      if (isEditableTarget) {
        if (event.key === "Escape") {
          inputRef.current?.blur();
        }
        return;
      }

      // "/" shortcut to focus search bar
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        event.preventDefault();
        if (window.scrollY > range) {
          animateScrollTo(range);
        }
        inputRef.current?.focus({ preventScroll: true });
        inputRef.current?.select();
        return;
      }

      if (
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        CANCEL_SCROLL_KEYS.has(event.key)
      ) {
        cancelProgrammaticScroll();
      }

      if (event.key === "Enter" && window.scrollY < range) {
        event.preventDefault();
        scrollToResults();
      } else if (event.key === "Escape" && window.scrollY > 0) {
        event.preventDefault();
        scrollToSplash();
      }
    };

    syncScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("wheel", cancelProgrammaticScroll, { passive: true });
    window.addEventListener("touchmove", cancelProgrammaticScroll, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelProgrammaticScroll();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("wheel", cancelProgrammaticScroll);
      window.removeEventListener("touchmove", cancelProgrammaticScroll);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [animateScrollTo, cancelProgrammaticScroll, scrollToResults, scrollToSplash]);

  const handleCategoryChange = useCallback(
    (nextCategory: ResultCategory) => {
      setActiveCategory(nextCategory);
      const range = getScrollRange();
      if (window.scrollY < range) {
        animateScrollTo(range);
      }
    },
    [animateScrollTo]
  );

  useLayoutEffect(() => {
    const measure = (animated: boolean) => {
      const el = tabRefs.current[activeCategory];
      if (!el) return;
      setIndicator({
        left: el.offsetLeft,
        width: el.offsetWidth,
        animated,
      });
    };

    const shouldAnimate = indicatorInitializedRef.current;
    indicatorInitializedRef.current = true;
    measure(shouldAnimate);

    const onResize = () => measure(false);
    window.addEventListener("resize", onResize, { passive: true });
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) measure(false);
    });

    return () => {
      active = false;
      window.removeEventListener("resize", onResize);
    };
  }, [activeCategory]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim()) {
      setQuery(DEFAULT_QUERY);
    }
    if (query.trim().toLowerCase().replace(/\s+/g, " ") === "do a barrel roll" || query.trim().toLowerCase().replace(/\s+/g, " ") === "barrel roll") {
      triggerBarrelRoll();
    }
    scrollToResults();
  };

  const handleReset = () => {
    setQuery(DEFAULT_QUERY);
    setActiveCategory("all");
    setIsRolling(false);
  };

  const handleQuickFilter = (term: string) => {
    setQuery(term.toUpperCase());
    setActiveCategory("all");
    scrollToResults();
  };

  const handleSelectSuggestion = (value: string) => {
    setQuery(value.toUpperCase());
    setActiveCategory("all");
    scrollToResults();
  };

  const metaCountText = `About ${items.length} ${
    items.length === 1 ? "result" : "results"
  } (${timing} seconds)`;

  const showPaa = !isFiltered && activeCategory === "all" && !easterEgg;
  const hideMobilePanel =
    isFiltered || activeCategory !== "all" || Boolean(easterEgg);

  const stageClass = [
    "egg-stage relative z-[1] mx-auto max-w-[1120px] min-h-lvh pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-8 pt-[var(--top-offset)]",
    easterEgg === "askew" ? "egg-stage-askew" : "",
    isRolling ? "egg-stage-barrel-roll" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main
      ref={mainRef}
      className="relative min-h-lvh bg-black text-white overflow-x-clip"
    >
      <SplashBackdrop />

      <div aria-hidden="true" className="scroll-bottom-mist">
        <div className="scroll-bottom-mist-inner" />
      </div>

      {/* Scroll runway for the continuous splash-to-results morph */}
      <div aria-hidden="true" className="sda-runway" />

      <div
        className={stageClass}
        onAnimationEnd={(event) => {
          if (event.animationName === "egg-barrel-roll") {
            setIsRolling(false);
          }
        }}
      >
        <SearchBar
          query={query}
          isFocused={isFocused}
          showResultsChrome={autocompleteReady}
          inputRef={inputRef}
          onQueryChange={setQuery}
          onFocusChange={handleFocusChange}
          onSubmit={handleSubmit}
          onSelectSuggestion={handleSelectSuggestion}
          onReset={handleReset}
        />

        <div
          aria-hidden={!resultsInteractive}
          className={`mt-4 sm:mt-9 ${
            resultsInteractive ? "" : "pointer-events-none select-none"
          }`}
        >
          <div className="sda-meta">
            <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-[var(--text-muted)]">
              <p>{metaCountText}</p>
              {isFiltered && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={`Clear filter ${query.trim()}`}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-wash)] border border-[var(--accent-wash-border)] min-h-[36px] px-3 py-1.5 sm:min-h-0 sm:px-2.5 sm:py-0.5 text-[12px] text-[var(--mark-text)] hover:bg-[var(--accent-wash-hover)] transition-colors cursor-pointer"
                >
                  <span>{query.trim()}</span>
                  <span aria-hidden="true" className="leading-none text-[13px]">
                    ×
                  </span>
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Filter results by category"
              className="relative mt-2 sm:mt-3 flex flex-nowrap items-center gap-6"
            >
              {RESULT_TABS.map((tab) => {
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleCategoryChange(tab.id)}
                    className={`relative min-h-[44px] inline-flex items-center sm:min-h-0 sm:pb-2 sm:pt-1 text-[13px] tracking-[0.005em] transition-colors cursor-pointer before:content-[''] before:absolute before:-inset-x-2 before:inset-y-0 sm:before:hidden ${
                      isActive
                        ? `text-white ${
                            indicator === null
                              ? "after:absolute after:inset-x-0 after:bottom-1.5 sm:after:bottom-0 after:h-[2px] after:rounded-full after:bg-[var(--accent-primary)]"
                              : ""
                          }`
                        : "text-[var(--text-muted)] hover:text-[var(--text-emphasis)]"
                    }`}
                  >
                    <span className="inline-grid">
                      <span
                        aria-hidden="true"
                        className="col-start-1 row-start-1 font-semibold invisible select-none"
                      >
                        {tab.label}
                      </span>
                      <span
                        className={`col-start-1 row-start-1 ${
                          isActive ? "font-semibold" : "font-medium"
                        }`}
                      >
                        {tab.label}
                      </span>
                    </span>
                  </button>
                );
              })}

              {indicator !== null && (
                <span
                  aria-hidden="true"
                  className={`tab-indicator pointer-events-none absolute left-0 bottom-1.5 sm:bottom-0 h-[2px] rounded-full bg-[var(--accent-primary)] ${
                    indicator.animated ? "tab-indicator-animated" : ""
                  }`}
                  style={{
                    width: `${indicator.width}px`,
                    transform: `translate3d(${indicator.left}px, 0, 0)`,
                  }}
                />
              )}
            </div>
          </div>

          <div className="sda-panel">
            <div
              className={`mt-3 sm:mt-4 ${
                hideMobilePanel ? "hidden min-[901px]:block" : ""
              }`}
            >
              <KnowledgePanel />
            </div>
          </div>

          <div className="sda-results mt-6 sm:mt-8 pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
            {easterEgg && (
              <EasterEggStage
                kind={easterEgg}
                onReset={handleReset}
                onReplayRoll={triggerBarrelRoll}
              />
            )}

            <SearchResultsList
              items={items}
              query={query}
              isFiltered={isFiltered}
              tokens={tokens}
              onQuickFilter={handleQuickFilter}
              onReset={handleReset}
            />

            {showPaa && <PeopleAlsoAsk onQuickFilter={handleQuickFilter} />}
          </div>
        </div>
      </div>
    </main>
  );
}
