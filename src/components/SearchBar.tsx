"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import {
  AUTOCOMPLETE_SUGGESTIONS,
  DEFAULT_QUERY,
} from "@/data/portfolio";

interface SearchBarProps {
  query: string;
  isFocused: boolean;
  showResultsChrome: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onQueryChange: (value: string) => void;
  onFocusChange: (focused: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSelectSuggestion: (value: string) => void;
  onReset: () => void;
}

const SHIMMER_FALLOFF_PX = 520;

export function SearchBar({
  query,
  isFocused,
  showResultsChrome,
  inputRef,
  onQueryChange,
  onFocusChange,
  onSubmit,
  onSelectSuggestion,
  onReset,
}: SearchBarProps) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const shimmerRef = useRef<HTMLSpanElement | null>(null);
  const dropdownRef = useRef<HTMLUListElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dropdownMaxHeight, setDropdownMaxHeight] = useState<number | null>(
    null
  );

  useEffect(() => {
    const canHover =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!canHover) return;

    const lastPointer = { x: 0, y: 0, active: false };
    let rafId: number | null = null;

    const hideShimmer = () => {
      const shimmerEl = shimmerRef.current;
      if (!shimmerEl) return;
      shimmerEl.style.setProperty("--rim-opacity", "0");
      shimmerEl.style.setProperty("--sheen-opacity", "0");
    };

    const updateShimmer = () => {
      rafId = null;
      const formEl = formRef.current;
      const shimmerEl = shimmerRef.current;
      if (!formEl || !shimmerEl || !lastPointer.active) return;

      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReducedMotion) {
        hideShimmer();
        return;
      }

      // Read layout rect before writing any inline styles (zero layout thrash).
      const rect = formEl.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) {
        hideShimmer();
        return;
      }

      const localX = lastPointer.x - rect.left;
      const localY = lastPointer.y - rect.top;

      // Nearest-edge directional projection so the rim glint tracks from anywhere.
      const clampedX = Math.max(0, Math.min(rect.width, localX));
      const clampedY = Math.max(0, Math.min(rect.height, localY));
      const vx = localX - clampedX;
      const vy = localY - clampedY;
      const dist = Math.hypot(vx, vy);

      const outset = dist > 0 ? Math.min(26, dist * 0.22) : 0;
      const shimmerX = dist > 0 ? clampedX + (vx / dist) * outset : localX;
      const shimmerY = dist > 0 ? clampedY + (vy / dist) * outset : localY;

      const u = Math.max(0, 1 - dist / SHIMMER_FALLOFF_PX);
      const ease = u * u * (3 - 2 * u);
      const rimOpacity = 0.55 + ease * 0.45;
      const sheenOpacity = 0.15 + ease * 0.85;

      shimmerEl.style.setProperty("--shimmer-x", `${shimmerX.toFixed(1)}px`);
      shimmerEl.style.setProperty("--shimmer-y", `${shimmerY.toFixed(1)}px`);
      shimmerEl.style.setProperty("--rim-opacity", rimOpacity.toFixed(3));
      shimmerEl.style.setProperty("--sheen-opacity", sheenOpacity.toFixed(3));
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateShimmer);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      lastPointer.x = event.clientX;
      lastPointer.y = event.clientY;
      lastPointer.active = true;
      scheduleUpdate();
    };

    const onPointerLeave = () => {
      lastPointer.active = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      hideShimmer();
    };

    const onScroll = () => {
      if (lastPointer.active) {
        scheduleUpdate();
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, {
      passive: true,
    });
    window.addEventListener("blur", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave
      );
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const isCustomQuery =
    query.trim().length > 0 &&
    query.trim().toUpperCase() !== DEFAULT_QUERY;

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed || trimmed === DEFAULT_QUERY.toLowerCase()) {
      return AUTOCOMPLETE_SUGGESTIONS;
    }
    const matches = AUTOCOMPLETE_SUGGESTIONS.filter(
      (s) =>
        s.query.toLowerCase().includes(trimmed) ||
        s.label.toLowerCase().includes(trimmed)
    );
    return matches.length > 0 ? matches : AUTOCOMPLETE_SUGGESTIONS.slice(0, 4);
  }, [query]);

  const showDropdown = isFocused && showResultsChrome && suggestions.length > 0;

  useEffect(() => {
    setActiveIndex(-1);
  }, [query, showDropdown]);

  useEffect(() => {
    if (!showDropdown || typeof window === "undefined") {
      setDropdownMaxHeight(null);
      return;
    }

    const isMobile =
      typeof window.matchMedia === "function" &&
      !window.matchMedia("(min-width: 640px)").matches;
    if (!isMobile || !window.visualViewport) {
      setDropdownMaxHeight(null);
      return;
    }

    const vv = window.visualViewport;
    const updateMaxHeight = () => {
      const formEl = formRef.current;
      if (!formEl) return;
      const rect = formEl.getBoundingClientRect();
      const available = vv.height - (rect.bottom - vv.offsetTop) - 16;
      setDropdownMaxHeight(Math.round(Math.max(150, Math.min(340, available))));
    };

    updateMaxHeight();
    vv.addEventListener("resize", updateMaxHeight);
    vv.addEventListener("scroll", updateMaxHeight);
    window.addEventListener("scroll", updateMaxHeight, { passive: true });

    return () => {
      vv.removeEventListener("resize", updateMaxHeight);
      vv.removeEventListener("scroll", updateMaxHeight);
      window.removeEventListener("scroll", updateMaxHeight);
    };
  }, [showDropdown]);

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      const chosen = suggestions[activeIndex];
      if (chosen) {
        onSelectSuggestion(chosen.query);
      }
    }
  };

  const typographyClass =
    "sda-input font-[family-name:var(--font-display)] uppercase font-semibold tracking-[0.015em] leading-none pr-2";

  return (
    <div className="sda-bar-slot relative w-full z-20">
      <div className="sda-pin relative w-full h-full">
        <form
          ref={formRef}
          role="search"
          onSubmit={onSubmit}
          className="search-pill sda-pill absolute top-0 w-full flex items-center rounded-full"
        >
          <span
            ref={shimmerRef}
            aria-hidden="true"
            className="search-pill-shimmer"
          />

          <div className="relative z-[2] flex w-full h-full items-center rounded-full overflow-hidden">
            <div className="relative flex-1 min-w-0 h-full">
              <input
                ref={inputRef}
                id="portfolio-search-input"
                type="text"
                role="combobox"
                aria-expanded={showDropdown}
                aria-controls="search-autocomplete-listbox"
                aria-autocomplete="list"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={handleInputKeyDown}
                onFocus={() => onFocusChange(true)}
                onBlur={(e) => {
                  if (dropdownRef.current?.contains(e.relatedTarget as Node)) {
                    return;
                  }
                  onFocusChange(false);
                }}
                placeholder={DEFAULT_QUERY}
                aria-label="Search Tanner Callahan"
                enterKeyHint="search"
                inputMode="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className={`w-full h-full bg-transparent text-white placeholder:text-white/50 caret-white focus:outline-none ${typographyClass}`}
              />

              {!isFocused && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre ${typographyClass}`}
                >
                  <span className="invisible">{query || DEFAULT_QUERY}</span>
                  <span className="sda-cursor inline-flex items-center h-full shrink-0">
                    <span className="inline-block w-[2px] h-[0.98em] ml-[0.16em] bg-white shadow-[0_0_8px_rgba(255,255,255,0.45)] animate-cursor-blink" />
                  </span>
                </div>
              )}
            </div>

            <div className="sda-actions flex items-center shrink-0 gap-1">
              {showResultsChrome && !isFocused && !isCustomQuery && (
                <kbd
                  aria-hidden="true"
                  className="glass-chip hidden sm:inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 mr-0.5 rounded-[5px] font-mono text-[11px] text-[var(--text-muted)]"
                >
                  /
                </kbd>
              )}

              {isCustomQuery && (
                <button
                  type="button"
                  onClick={onReset}
                  aria-label="Reset search query"
                  className="flex items-center justify-center w-11 h-11 sm:w-8 sm:h-8 rounded-full text-[var(--text-muted)] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}

              <button
                type="submit"
                aria-label="Search"
                className="flex items-center justify-center w-11 h-11 sm:w-9 sm:h-9 rounded-full text-[var(--text-muted)] hover:text-white transition-colors cursor-pointer"
              >
                <svg
                  width={22}
                  height={22}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="sda-icon origin-center"
                >
                  <circle cx="11" cy="11" r="7.5" />
                  <line x1="16.65" y1="16.65" x2="21" y2="21" />
                </svg>
              </button>
            </div>
          </div>
        </form>

        {showDropdown && (
          <ul
            ref={dropdownRef}
            id="search-autocomplete-listbox"
            role="listbox"
            aria-label="Search suggestions"
            style={
              dropdownMaxHeight !== null
                ? { maxHeight: `${dropdownMaxHeight}px` }
                : undefined
            }
            className="glass-elevated absolute top-[calc(100%+8px)] left-0 w-full max-w-[580px] z-30 rounded-[14px] py-1.5 max-h-[min(240px,42svh)] overflow-y-auto overscroll-contain sm:max-h-none sm:overflow-hidden"
          >
            {suggestions.map((suggestion, idx) => {
              const isSelected = idx === activeIndex;
              const isHorangi = suggestion.query.toLowerCase() === "horangi";
              const isWhoami = suggestion.query.toLowerCase() === "whoami";
              return (
                <li
                  key={suggestion.query}
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  onPointerDown={(e) => {
                    if (e.pointerType !== "touch") {
                      e.preventDefault();
                    }
                  }}
                  onClick={() => onSelectSuggestion(suggestion.query)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex items-center justify-between gap-3 px-4 min-h-[44px] py-2.5 sm:min-h-0 sm:py-2 text-[13px] cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[var(--accent-wash)] text-[var(--mark-text)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--accent-wash)] hover:text-[var(--mark-text)]"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {isWhoami ? (
                      <span
                        aria-hidden="true"
                        className="font-mono text-[11px] text-[var(--text-muted)] shrink-0"
                      >
                        &gt;_
                      </span>
                    ) : isHorangi ? (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[var(--accent-egg)] shrink-0"
                      />
                    ) : (
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className="text-[var(--text-muted)] shrink-0"
                      >
                        <circle cx="11" cy="11" r="7.5" />
                        <line x1="16.65" y1="16.65" x2="21" y2="21" />
                      </svg>
                    )}
                    <span className="truncate">{suggestion.query}</span>
                  </span>

                  <span
                    className={`shrink-0 ${
                      suggestion.kind === "easter-egg"
                        ? "glass-chip rounded-full px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.04em] text-[var(--text-muted)]"
                        : "text-[11.5px] text-[var(--text-muted)]"
                    }`}
                  >
                    {suggestion.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
