"use client";

import { useState, type ReactNode } from "react";
import type { SearchResultItem } from "@/data/portfolio";

interface SearchResultsListProps {
  items: SearchResultItem[];
  query: string;
  isFiltered: boolean;
  tokens: string[];
  onQuickFilter: (term: string) => void;
  onReset: () => void;
}

const SUGGESTED_TERMS = ["best buy", "kafka", "razer", "education"];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightMatches(
  text: string,
  tokens: string[],
  enabled: boolean
): ReactNode {
  if (!enabled) return text;
  const activeTokens = tokens.filter((t) => t.length >= 2);
  if (activeTokens.length === 0) return text;

  const pattern = new RegExp(
    `(${activeTokens.map(escapeRegExp).join("|")})`,
    "gi"
  );
  const parts = text.split(pattern);
  if (parts.length === 1) return text;

  const lowerSet = new Set(activeTokens.map((t) => t.toLowerCase()));
  return parts.map((part, idx) =>
    lowerSet.has(part.toLowerCase()) ? (
      <mark
        key={`${part}-${idx}`}
        className="bg-[var(--mark-bg)] text-[var(--mark-text)] font-semibold rounded-[3px] px-[2px]"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function SearchResultsList({
  items,
  query,
  isFiltered,
  tokens,
  onQuickFilter,
  onReset,
}: SearchResultsListProps) {
  const [activeSitelink, setActiveSitelink] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="max-w-[720px] pt-2 pb-16">
        <p className="text-[16px] text-white">
          No results found for{" "}
          <span className="font-semibold">&ldquo;{query.trim()}&rdquo;</span>.
        </p>
        <p className="mt-2 text-[14px] text-[var(--text-muted)]">
          Try searching for a role, technology, or topic:
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {SUGGESTED_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => onQuickFilter(term)}
              className="glass-chip rounded-full min-h-[44px] px-4 py-2 sm:min-h-0 sm:px-3.5 sm:py-1.5 text-[13px] text-[var(--accent-primary)] hover:text-[var(--mark-text)] cursor-pointer"
            >
              {term}
            </button>
          ))}
          <button
            type="button"
            onClick={onReset}
            className="glass-pill rounded-full min-h-[44px] px-4 py-2 sm:min-h-0 sm:px-3.5 sm:py-1.5 text-[13px] text-white cursor-pointer"
          >
            Reset to TANNER CALLAHAN
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="results-list max-w-[720px] divide-y divide-white/[0.06] sm:divide-y-0 sm:space-y-8">
      {items.map((item) => {
        const selectedSitelink = item.sitelinks?.find(
          (link) => link.id === activeSitelink
        );

        return (
          <article
            key={item.id}
            className="sda-view-item group pt-6 first:pt-0 pb-6 last:pb-0 sm:py-0"
          >
            <div className="flex items-center gap-2 min-w-0 text-[12px] sm:text-[13px] leading-snug text-[var(--text-muted)] tracking-[0.005em]">
              {item.isCurrent ? (
                <>
                  <span
                    aria-hidden="true"
                    className="w-[7px] h-[7px] rounded-full bg-[var(--accent-status)] shrink-0"
                  />
                  <span className="sr-only">Current role: </span>
                </>
              ) : (
                <span
                  aria-hidden="true"
                  className="w-[5px] h-[5px] rounded-full bg-[var(--text-muted)] shrink-0"
                />
              )}
              <span className="truncate sm:whitespace-normal">
                {item.breadcrumb}
              </span>
            </div>

            <h2 className="mt-1 text-[16.5px] sm:text-[18px] font-semibold leading-[1.32] sm:leading-snug tracking-[-0.01em] sm:tracking-normal text-white [@media(hover:hover)]:group-hover:text-[var(--accent-primary)] transition-colors">
              {highlightMatches(item.title, tokens, isFiltered)}
            </h2>

            {item.summary && (
              <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--text-secondary)]">
                {highlightMatches(item.summary, tokens, isFiltered)}
              </p>
            )}

            {item.bullets && item.bullets.length > 0 && (
              <ul className="mt-2 space-y-2 sm:mt-1.5 sm:space-y-1">
                {item.bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="flex items-start gap-2.5 text-[13.5px] leading-[1.55] text-[var(--text-secondary)]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-[8px] w-[3.5px] h-[3.5px] rounded-full bg-[var(--text-muted)] shrink-0"
                    />
                    <span>{highlightMatches(bullet, tokens, isFiltered)}</span>
                  </li>
                ))}
              </ul>
            )}

            {item.techTags && item.techTags.length > 0 && (
              <div
                aria-label="Technologies"
                className="mt-3 flex flex-nowrap overflow-x-auto gap-2 -mx-4 px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 sm:flex-wrap sm:gap-1.5"
              >
                {item.techTags.map((tag) => {
                  const tagLower = tag.toLowerCase();
                  const isActiveTag =
                    isFiltered &&
                    tokens.some(
                      (token) => token.length >= 2 && tagLower.includes(token)
                    );
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={isActiveTag}
                      onClick={() =>
                        isActiveTag ? onReset() : onQuickFilter(tag)
                      }
                      className={`shrink-0 rounded-full min-h-[36px] px-3 py-1.5 text-[12px] sm:min-h-0 sm:px-2.5 sm:py-0.5 sm:text-[11.5px] cursor-pointer ${
                        isActiveTag
                          ? "border bg-[var(--accent-wash)] border-[var(--accent-wash-border)] text-[var(--mark-text)] transition-colors"
                          : "glass-chip text-[var(--text-muted)] hover:text-[var(--mark-text)]"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}

            {item.sitelinks && item.sitelinks.length > 0 && (
              <div className="mt-3">
                <div className="grid grid-cols-1 min-[901px]:grid-cols-2 gap-x-8 gap-y-1 sm:gap-y-2">
                  {item.sitelinks.map((link) => {
                    const isActive = activeSitelink === link.id;
                    return (
                      <div key={link.id} className="min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSitelink(isActive ? null : link.id)
                          }
                          aria-expanded={isActive}
                          className="w-full min-h-[44px] py-2 px-2 -mx-2 rounded-[8px] active:bg-white/[0.05] inline-flex items-center gap-1.5 text-left text-[13.5px] leading-snug text-[var(--accent-primary)] [@media(hover:hover)]:hover:underline cursor-pointer min-[901px]:w-auto min-[901px]:min-h-0 min-[901px]:p-0 min-[901px]:m-0 min-[901px]:items-start"
                        >
                          <span
                            aria-hidden="true"
                            className="text-[var(--accent-primary)]"
                          >
                            ›
                          </span>
                          <span>{link.label}</span>
                        </button>
                        {link.subtext && (
                          <p className="pl-3.5 mt-0.5 text-[12px] leading-snug text-[var(--text-muted)]">
                            {link.subtext}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {selectedSitelink && (
                  <div className="glass-panel mt-3 rounded-[12px] px-3.5 py-2.5 text-[13px] leading-[1.5] text-[var(--text-secondary)]">
                    <span className="font-semibold text-white">
                      {selectedSitelink.label}:{" "}
                    </span>
                    {selectedSitelink.detail}
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
