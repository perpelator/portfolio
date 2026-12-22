"use client";

import { useEffect, useRef } from "react";

export function SplashBackdrop() {
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canHover =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!canHover) return;

    const pointer = { x: 0, y: 0, active: false };
    let rafId: number | null = null;

    const hideSpot = () => {
      spotlightRef.current?.style.setProperty("--spot-opacity", "0");
    };

    const paint = () => {
      rafId = null;
      const el = spotlightRef.current;
      if (!el || !pointer.active) return;

      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReducedMotion) {
        hideSpot();
        return;
      }

      el.style.setProperty("--spot-x", `${pointer.x.toFixed(1)}px`);
      el.style.setProperty("--spot-y", `${pointer.y.toFixed(1)}px`);
      el.style.setProperty("--spot-opacity", "1");
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(paint);
      }
    };

    const onLeave = () => {
      pointer.active = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      hideSpot();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave, {
      passive: true,
    });
    window.addEventListener("blur", onLeave);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      <div className="bg-dots-ambient bg-dots-parallax" />
      <div ref={spotlightRef} className="bg-dots-spotlight absolute inset-0">
        <div className="bg-dots-spotlight-bloom absolute inset-0" />
        <div className="bg-dots-spotlight-grid bg-dots-parallax" />
      </div>
    </div>
  );
}
