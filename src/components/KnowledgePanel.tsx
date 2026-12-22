"use client";

import { useState } from "react";
import { PROFILE } from "@/data/portfolio";
import { ContactText } from "@/components/ContactText";

export function KnowledgePanel() {
  const [avatarSrc, setAvatarSrc] = useState(PROFILE.avatarSrc);

  const handleAvatarError = () => {
    if (avatarSrc !== PROFILE.avatarFallbackSrc) {
      setAvatarSrc(PROFILE.avatarFallbackSrc);
    }
  };

  const pillClass =
    "glass-pill inline-flex items-center justify-center rounded-full min-h-[42px] px-3.5 py-2 sm:min-h-0 sm:py-1.5 text-[12.5px] font-medium text-[var(--text-emphasis)] hover:text-white whitespace-nowrap";

  const primaryCtaClass =
    "glass-pill-primary inline-flex items-center justify-center rounded-full min-h-[42px] px-3.5 py-2 sm:min-h-0 sm:py-1.5 text-[12.5px] font-semibold whitespace-nowrap";

  return (
    <section
      aria-label="Knowledge panel"
      className="glass-panel relative rounded-[16px] p-4 sm:p-6"
    >
      <span aria-hidden="true" className="kp-sweep-frame">
        <span className="kp-sweep-beam" />
      </span>
      <span aria-hidden="true" className="kp-sweep-rim" />

      <div className="relative z-[2] flex flex-col gap-5 min-[901px]:grid min-[901px]:grid-cols-[160px_minmax(0,1fr)_280px] lg:grid-cols-[160px_minmax(0,1fr)_300px] min-[901px]:gap-7 min-[901px]:items-start">
        {/* Desktop left portrait */}
        <div className="hidden min-[901px]:block shrink-0">
          <img
            src={avatarSrc}
            alt={PROFILE.name}
            width={160}
            height={180}
            onError={handleAvatarError}
            className="w-[160px] h-[180px] rounded-[12px] object-cover bg-white/[0.04] ring-1 ring-inset ring-white/[0.08]"
          />
        </div>

        {/* Center column (with inline mobile header row) */}
        <div className="min-w-0">
          <div className="flex items-center gap-3.5 min-[901px]:block">
            <img
              src={avatarSrc}
              alt=""
              aria-hidden="true"
              width={68}
              height={78}
              onError={handleAvatarError}
              className="w-[68px] h-[78px] rounded-[11px] object-cover bg-white/[0.04] ring-1 ring-inset ring-white/[0.08] shrink-0 min-[901px]:hidden"
            />
            <div className="min-w-0">
              <h1 className="text-[21px] sm:text-[24px] font-bold leading-tight tracking-[-0.015em] text-white">
                {PROFILE.name}
              </h1>
              <p className="mt-1 text-[13px] sm:text-[14px] leading-[1.38] text-[var(--text-muted)]">
                {PROFILE.subtitle}
              </p>
            </div>
          </div>

          <p className="mt-3 sm:mt-3.5 text-[13px] sm:text-[14px] leading-[1.52] sm:leading-[1.58] text-[var(--text-secondary)]">
            {PROFILE.summary}
          </p>

          <div className="mt-3.5 sm:mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <a
              href={PROFILE.links.resume}
              target="_blank"
              rel="noopener noreferrer"
              className={primaryCtaClass}
            >
              Resume (PDF)
            </a>
            <a
              href={PROFILE.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              LinkedIn
            </a>
            <a
              href={PROFILE.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className={pillClass}
            >
              GitHub
            </a>
            <a
              href={`mailto:${PROFILE.links.email}`}
              aria-label={`Email ${PROFILE.links.email}`}
              className={pillClass}
            >
              <span className="sm:hidden">Email</span>
              <span className="hidden sm:inline">{PROFILE.links.email}</span>
            </a>
          </div>
        </div>

        {/* Right column: quick facts */}
        <ul className="grid grid-cols-2 gap-x-3.5 gap-y-2.5 border-t border-white/[0.08] pt-3.5 min-[901px]:block min-[901px]:space-y-3 min-[901px]:border-t-0 min-[901px]:pt-0 min-[901px]:pl-2">
          {PROFILE.quickFacts.map((fact) => {
            const isCurrent = fact.label === "Current";
            const mobileOrderClass =
              fact.label === "Current"
                ? "max-[900px]:order-1"
                : fact.label === "Education"
                ? "max-[900px]:order-2"
                : fact.label === "Focus"
                ? "max-[900px]:order-3 max-[900px]:col-span-2"
                : fact.label === "Contact"
                ? "max-[900px]:order-4 max-[900px]:col-span-2"
                : "max-[900px]:col-span-2";
            return (
              <li
                key={fact.label}
                className={`flex items-start gap-2.5 ${mobileOrderClass}`}
              >
                {isCurrent ? (
                  <span
                    aria-hidden="true"
                    className="mt-[6px] w-1.5 h-1.5 rounded-full bg-[var(--accent-status)] shrink-0"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="mt-[7px] ml-[1px] w-[4px] h-[4px] rounded-full bg-[var(--text-muted)] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold leading-snug text-white">
                    {isCurrent && <span className="sr-only">Active role: </span>}
                    {fact.label}
                  </div>
                  <div className="mt-0.5 text-[12.5px] leading-[1.45] text-[var(--text-muted)] break-words">
                    <ContactText text={fact.value} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
