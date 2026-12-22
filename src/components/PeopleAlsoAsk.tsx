"use client";

import { useState } from "react";
import { PEOPLE_ALSO_ASK } from "@/data/portfolio";
import { ContactText } from "@/components/ContactText";

interface PeopleAlsoAskProps {
  onQuickFilter: (query: string) => void;
}

export function PeopleAlsoAsk({ onQuickFilter }: PeopleAlsoAskProps) {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      aria-label="People also ask"
      className="sda-view-paa max-w-[720px] mt-8 sm:mt-10"
    >
      <h2 className="text-[13px] font-medium text-[var(--text-muted)] mb-2.5">
        People also ask
      </h2>

      <div className="glass-panel rounded-[14px] divide-y divide-white/[0.08] overflow-hidden">
        {PEOPLE_ALSO_ASK.map((item) => {
          const isOpen = Boolean(openIds[item.id]);
          const panelId = `paa-panel-${item.id}`;
          return (
            <div key={item.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="w-full flex items-center justify-between gap-4 px-4 min-h-[48px] py-3.5 sm:min-h-0 sm:py-3 text-left text-[13.5px] sm:text-[14px] font-medium text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
              >
                <span>{item.question}</span>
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
                  className={`paa-chevron shrink-0 text-[var(--text-muted)] ${
                    isOpen ? "rotate-180" : ""
                  }`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              <div
                id={panelId}
                role="region"
                aria-hidden={!isOpen}
                className={`paa-panel ${isOpen ? "paa-panel-open" : ""}`}
              >
                <div className="overflow-hidden min-h-0">
                  <div className="paa-panel-inner px-4 pb-3.5 text-[13.5px] leading-[1.58] text-[var(--text-secondary)]">
                    <p>
                      <ContactText text={item.answer} tabIndex={isOpen ? 0 : -1} />
                    </p>
                    {item.actions && item.actions.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2 sm:gap-1.5">
                        {item.actions.map((action) => (
                          <button
                            key={action.label}
                            type="button"
                            tabIndex={isOpen ? 0 : -1}
                            onClick={() => onQuickFilter(action.query)}
                            className="glass-chip rounded-full min-h-[38px] px-3 py-1.5 text-[12px] sm:min-h-0 sm:px-2.5 sm:py-0.5 sm:text-[11.5px] font-mono text-[var(--accent-primary)] hover:text-[var(--mark-text)] cursor-pointer"
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
