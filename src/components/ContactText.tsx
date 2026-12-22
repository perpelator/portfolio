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
          className="text-[#D8DBE0] hover:text-[var(--accent-primary)] hover:underline transition-colors"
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
          className="text-[#D8DBE0] hover:text-[var(--accent-primary)] hover:underline transition-colors"
        >
          {part}
        </a>
      );
    }
    return part;
  });
}
