"use client";

import { useEffect, useRef } from "react";
import type { EasterEggKind } from "@/data/portfolio";

interface EasterEggStageProps {
  kind: EasterEggKind;
  onReset: () => void;
  onReplayRoll: () => void;
}

function HorangiCard({ onReset }: { onReset: () => void }) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const canHover =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!canHover) return;

    const resetCard = () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--scale", "1");
      el.style.setProperty("--mx", "0.5");
      el.style.setProperty("--my", "0.5");
      el.style.setProperty("--foil-opacity", "0");
      el.dataset.hovering = "false";
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const reduced =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        resetCard();
        return;
      }

      const rect = el.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      const rx = (0.5 - ny) * 16; // ±8deg
      const ry = (nx - 0.5) * 16; // ±8deg

      el.dataset.hovering = "true";
      el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      el.style.setProperty("--scale", "1.02");
      el.style.setProperty("--mx", nx.toFixed(3));
      el.style.setProperty("--my", ny.toFixed(3));
      el.style.setProperty("--foil-opacity", "0.9");
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", resetCard, { passive: true });
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", resetCard);
    };
  }, []);

  return (
    <div className="mb-8 flex flex-col items-center sm:items-start gap-3">
      <div className="horangi-scene">
        <div
          ref={cardRef}
          className="horangi-card rounded-[16px] border border-[var(--accent-egg-border)] p-4"
        >
          <div aria-hidden="true" className="horangi-foil rounded-[16px]" />

          <div className="relative z-[2] flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[var(--accent-egg)]">
                HorangiTCG • Promo
              </div>
              <div className="mt-0.5 text-[17px] font-bold tracking-[-0.01em] text-white">
                Tanner Callahan
              </div>
            </div>
            <span className="rounded-full bg-[var(--accent-egg-wash)] border border-[var(--accent-egg-border)] px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[var(--accent-egg)]">
              Mythic
            </span>
          </div>

          <div className="relative z-[2] mt-3 rounded-[10px] bg-black/45 border border-white/[0.08] aspect-[16/10] flex flex-col items-center justify-center px-4 text-center overflow-hidden">
            <span className="font-[family-name:var(--font-display)] text-[34px] font-bold tracking-[0.06em] text-white/90 leading-none">
              TC
            </span>
            <span className="mt-2 font-mono text-[11px] tracking-[0.06em] uppercase text-[var(--text-muted)]">
              Backend Architect • #001
            </span>
          </div>

          <div className="relative z-[2] mt-3 grid grid-cols-3 gap-2 pt-3 border-t border-white/[0.08] text-center">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Search
              </div>
              <div className="mt-0.5 text-[14px] font-semibold text-[var(--text-emphasis)]">
                98
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Events
              </div>
              <div className="mt-0.5 text-[14px] font-semibold text-[var(--text-emphasis)]">
                95
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                AI Bots
              </div>
              <div className="mt-0.5 text-[14px] font-semibold text-[var(--text-emphasis)]">
                94
              </div>
            </div>
          </div>

          <p className="relative z-[2] mt-3 text-[11.5px] leading-[1.45] text-[var(--text-muted)]">
            Easter egg honoring Gen.G Esports&apos; Discord-based trading card game
            <span className="hidden [@media(hover:hover)]:inline"> — hover to tilt the foil.</span>
            <span className="[@media(hover:hover)]:hidden"> — Mythic foil promo edition.</span>
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="glass-pill rounded-full min-h-[44px] px-4 py-2 sm:min-h-0 sm:px-3 sm:py-1 text-[12px] text-[var(--text-emphasis)] hover:text-white cursor-pointer"
      >
        Reset search
      </button>
    </div>
  );
}

export function EasterEggStage({
  kind,
  onReset,
  onReplayRoll,
}: EasterEggStageProps) {
  if (kind === "whoami") {
    return (
      <section
        aria-label="Terminal easter egg"
        className="glass-panel-terminal mb-8 max-w-[720px] rounded-[14px] overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-2 bg-white/[0.03] border-b border-white/[0.08]">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-white/[0.16]" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/[0.16]" />
            <span className="w-2.5 h-2.5 rounded-full bg-white/[0.16]" />
          </div>
          <span className="font-mono text-[11px] sm:text-[11.5px] text-[var(--text-muted)] truncate min-w-0">
            tanner@tannercallahan.com:~
          </span>
          <button
            type="button"
            onClick={onReset}
            className="shrink-0 min-h-[44px] px-3 -my-2 -mr-2 inline-flex items-center sm:min-h-0 sm:p-0 sm:m-0 font-mono text-[11px] text-[var(--text-muted)] hover:text-white transition-colors cursor-pointer"
          >
            clear
          </button>
        </div>
        <div className="p-4 sm:p-5 font-mono text-[12.5px] sm:text-[13px] leading-[1.65] text-[var(--text-secondary)] overflow-x-auto">
          <div>
            <span className="text-[var(--text-muted)]">$</span>{" "}
            <span className="text-[var(--text-emphasis)] font-semibold">whoami</span>
          </div>
          <div className="mt-1 grid grid-cols-[68px_minmax(0,1fr)] gap-x-2 sm:block">
            <span className="text-[var(--text-muted)]">name:</span>{" "}
            <span>Tanner Callahan</span>
          </div>
          <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-x-2 sm:block">
            <span className="text-[var(--text-muted)]">role:</span>{" "}
            <span>Associate Software Engineer @ Best Buy</span>
          </div>
          <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-x-2 sm:block">
            <span className="text-[var(--text-muted)]">location:</span>{" "}
            <span>Minneapolis, MN</span>
          </div>
          <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-x-2 sm:block">
            <span className="text-[var(--text-muted)]">stack:</span>{" "}
            <span>Java, Python, C++, Kafka, Cassandra, BigTable, BigQuery, RabbitMQ, Cloud Schedulers, Docker</span>
          </div>
          <div className="grid grid-cols-[68px_minmax(0,1fr)] gap-x-2 sm:block">
            <span className="text-[var(--text-muted)]">degrees:</span>{" "}
            <span>M.S. CS (Nov. 2026) &bull; B.S. CS (Jun. 2026) @ WGU</span>
          </div>
          <div className="mt-2 text-[var(--text-muted)]">
            # try: horangi | askew | do a barrel roll
          </div>
        </div>
      </section>
    );
  }

  if (kind === "horangi") {
    return <HorangiCard onReset={onReset} />;
  }

  if (kind === "barrel-roll") {
    return (
      <div className="glass-panel mb-6 max-w-[720px] flex flex-wrap items-center justify-between gap-3 rounded-[12px] px-4 py-2.5 text-[13px] text-[var(--text-secondary)]">
        <span>Classic search trick executed.</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReplayRoll}
            className="rounded-full bg-[var(--accent-wash)] border border-[var(--accent-wash-border)] min-h-[44px] px-4 py-2 sm:min-h-0 sm:px-3 sm:py-1 text-[12px] text-[var(--mark-text)] hover:bg-[var(--accent-wash-hover)] transition-colors cursor-pointer"
          >
            Roll again
          </button>
          <button
            type="button"
            onClick={onReset}
            className="glass-pill rounded-full min-h-[44px] px-4 py-2 sm:min-h-0 sm:px-3 sm:py-1 text-[12px] text-[var(--text-emphasis)] hover:text-white cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel mb-6 max-w-[720px] flex flex-wrap items-center justify-between gap-3 rounded-[12px] px-4 py-2.5 text-[13px] text-[var(--text-secondary)]">
      <span>Everything is slightly askew (1.4&deg;).</span>
      <button
        type="button"
        onClick={onReset}
        className="glass-pill rounded-full min-h-[44px] px-4 py-2 sm:min-h-0 sm:px-3 sm:py-1 text-[12px] text-[var(--text-emphasis)] hover:text-white cursor-pointer"
      >
        Straighten
      </button>
    </div>
  );
}
