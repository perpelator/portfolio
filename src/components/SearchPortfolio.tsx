"use client";

import {
  useCallback,
  useEffect,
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
export const PROGRAMMATIC_SCROLL_DURATION_MS = 1050;
export const PROGRAMMATIC_RETURN_DURATION_MS = 850;
const INTERACTIVE_THRESHOLD = 310;
const AUTOCOMPLETE_THRESHOLD = 500;
const MIN_PROGRAMMATIC_DURATION_MS = 220;
const MAX_PROGRAMMATIC_DURATION_MS = 1400;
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
  const isFocusedRef = useRef(isFocused);
  const interactiveRef = useRef(resultsInteractive);
  const autocompleteRef = useRef(autocompleteReady);
  const animRafRef = useRef<number | null>(null);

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

      const baseMs =
        clampedTarget > startY
          ? PROGRAMMATIC_SCROLL_DURATION_MS
          : PROGRAMMATIC_RETURN_DURATION_MS;
      const duration = Math.round(
        Math.min(
          MAX_PROGRAMMATIC_DURATION_MS,
          Math.max(
            MIN_PROGRAMMATIC_DURATION_MS,
            baseMs * (distance / SCROLL_RANGE)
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
    if (window.scrollY < SCROLL_RANGE) {
      animateScrollTo(SCROLL_RANGE);
    }
  }, [animateScrollTo]);

  const scrollToSplash = useCallback(() => {
    inputRef.current?.blur();
    if (window.scrollY > 0) {
      animateScrollTo(0);
    }
  }, [animateScrollTo]);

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

      if (!supportsNativeSDA && mainRef.current) {
        const t = Math.max(0, Math.min(1, y / SCROLL_RANGE));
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

      const nextInteractive = y >= INTERACTIVE_THRESHOLD;
      if (nextInteractive !== interactiveRef.current) {
        interactiveRef.current = nextInteractive;
        setResultsInteractive(nextInteractive);
      }

      const nextAuto = y >= AUTOCOMPLETE_THRESHOLD;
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

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditableTarget =
        isFocusedRef.current ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      // Cmd+K / Ctrl+K shortcut (works even while focused)
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        if (window.scrollY > SCROLL_RANGE) {
          animateScrollTo(SCROLL_RANGE);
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
        if (window.scrollY > SCROLL_RANGE) {
          animateScrollTo(SCROLL_RANGE);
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

      if (event.key === "Enter" && window.scrollY < SCROLL_RANGE) {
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
    window.addEventListener("touchstart", cancelProgrammaticScroll, { passive: true });
    window.addEventListener("pointerdown", cancelProgrammaticScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelProgrammaticScroll();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("wheel", cancelProgrammaticScroll);
      window.removeEventListener("touchstart", cancelProgrammaticScroll);
      window.removeEventListener("pointerdown", cancelProgrammaticScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [animateScrollTo, cancelProgrammaticScroll, scrollToResults, scrollToSplash]);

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

  const stageClass = [
    "egg-stage relative z-[1] mx-auto max-w-[1120px] min-h-dvh px-4 sm:px-8 pt-[var(--top-offset)]",
    easterEgg === "askew" ? "egg-stage-askew" : "",
    isRolling ? "egg-stage-barrel-roll" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main
      ref={mainRef}
      className="relative min-h-dvh bg-black text-white overflow-x-clip"
    >
      <SplashBackdrop />

      <div aria-hidden="true" className="scroll-bottom-mist">
        <div className="scroll-bottom-mist-inner" />
      </div>

      {/* Scroll runway for the continuous splash-to-results morph */}
      <div aria-hidden="true" style={{ height: "var(--scroll-range)" }} />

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
          onFocusChange={setIsFocused}
          onSubmit={handleSubmit}
          onSelectSuggestion={handleSelectSuggestion}
          onReset={handleReset}
        />

        <div
          aria-hidden={!resultsInteractive}
          className={`mt-7 sm:mt-9 ${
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
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-wash)] border border-[var(--accent-wash-border)] px-2.5 py-0.5 text-[12px] text-[var(--mark-text)] hover:bg-[var(--accent-wash-hover)] transition-colors cursor-pointer"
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
              className="mt-3 flex flex-wrap items-center gap-5 sm:gap-6"
            >
              {RESULT_TABS.map((tab) => {
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(tab.id)}
                    className={`relative pb-2 pt-1 text-[13px] tracking-[0.005em] transition-colors cursor-pointer ${
                      isActive
                        ? "text-white font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-[var(--accent-primary)]"
                        : "text-[var(--text-muted)] font-medium hover:text-[var(--text-emphasis)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sda-panel mt-4">
            <KnowledgePanel />
          </div>

          <div className="sda-results mt-8 pb-20">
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
