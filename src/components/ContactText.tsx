import type { ReactNode } from "react";

const CONTACT_PATTERN = /(mrtannercallahan@gmail\.com|\(951\)\s*524-8177)/g;

interface ContactTextProps {
  text: string;
  tabIndex?: number;
}

export function ContactText({ text, tabIndex }: ContactTextProps): ReactNode {
  const parts = text.split(CONTACT_PATTERN);
  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    if (part === "mrtannercallahan@gmail.com") {
      return (
        <a
          key={`${part}-${idx}`}
          href="mailto:mrtannercallahan@gmail.com"
          tabIndex={tabIndex}
          className="inline-flex items-center min-h-[34px] py-0.5 -my-0.5 underline decoration-white/25 underline-offset-2 sm:inline sm:min-h-0 sm:py-0 sm:my-0 sm:no-underline text-[#D8DBE0] hover:text-[var(--accent-primary)] hover:underline transition-colors"
        >
          {part}
        </a>
      );
    }
    if (/\(951\)\s*524-8177/.test(part)) {
      return (
        <a
          key={`${part}-${idx}`}
          href="tel:+19515248177"
          tabIndex={tabIndex}
          className="inline-flex items-center min-h-[34px] py-0.5 -my-0.5 underline decoration-white/25 underline-offset-2 sm:inline sm:min-h-0 sm:py-0 sm:my-0 sm:no-underline text-[#D8DBE0] hover:text-[var(--accent-primary)] hover:underline transition-colors"
        >
          {part}
        </a>
      );
    }
    return part;
  });
}
