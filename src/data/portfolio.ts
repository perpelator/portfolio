import portfolioData from "./portfolio-data.json";

export type ResultCategory = "all" | "experience" | "education";
export type EasterEggKind = "barrel-roll" | "askew" | "whoami" | "horangi";

export interface QuickFact {
  label: string;
  value: string;
}

export interface ProfileData {
  name: string;
  subtitle: string;
  avatarSrc: string;
  avatarFallbackSrc: string;
  summary: string;
  links: {
    linkedin: string;
    github: string;
    resume: string;
    email: string;
  };
  quickFacts: QuickFact[];
}

export interface SitelinkItem {
  id: string;
  label: string;
  subtext?: string;
  detail: string;
}

export interface SearchResultItem {
  id: string;
  breadcrumb: string;
  categories?: Exclude<ResultCategory, "all">[];
  isCurrent?: boolean;
  title: string;
  summary?: string;
  bullets?: string[];
  techTags?: string[];
  sitelinks?: SitelinkItem[];
  keywords: string[];
}

export interface AutocompleteSuggestion {
  query: string;
  label: string;
  kind: "topic" | "easter-egg";
}

export interface PaaItem {
  id: string;
  question: string;
  answer: string;
  actions?: { label: string; query: string }[];
}

export const DEFAULT_QUERY = "TANNER CALLAHAN";

// Auto-sync profile photo from GitHub (free, non-expiring URL).
// Override via NEXT_PUBLIC_GITHUB_USERNAME if needed.
export const GITHUB_USERNAME =
  process.env.NEXT_PUBLIC_GITHUB_USERNAME || "perpelator";
export const GITHUB_AVATAR_URL = `https://avatars.githubusercontent.com/${GITHUB_USERNAME}?size=400`;
export const AVATAR_FALLBACK_SRC = "/avatar.jpg";

export const RESULT_TABS: { id: ResultCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "experience", label: "Experience" },
  { id: "education", label: "Education" },
];

export const AUTOCOMPLETE_SUGGESTIONS: AutocompleteSuggestion[] = [
  { query: "Best Buy", label: "Current Role", kind: "topic" },
  { query: "Kafka", label: "Technology", kind: "topic" },
  { query: "Razer", label: "Experience", kind: "topic" },
  { query: "Education", label: "WGU · M.S. & B.S. CS", kind: "topic" },
  { query: "whoami", label: "Terminal", kind: "easter-egg" },
  { query: "horangi", label: "TCG Card", kind: "easter-egg" },
  { query: "askew", label: "Tilt", kind: "easter-egg" },
  { query: "do a barrel roll", label: "Spin", kind: "easter-egg" },
];

export const PEOPLE_ALSO_ASK: PaaItem[] = [
  {
    id: "distributed-systems",
    question: "What distributed systems has Tanner built?",
    answer:
      "At Best Buy, Tanner works on large-scale backend search infrastructure, search relevance algorithms, behavioral data dashboards, and event-driven data pipelines using Java, Python, SQL, Apache Kafka, RabbitMQ, Amazon S3, Apache Cassandra, BigTable, BigQuery, and Cloud Schedulers—including a best-selling rank algorithm integrating high-volume purchase transactions.",
    actions: [{ label: "Filter: Kafka", query: "Kafka" }],
  },
  {
    id: "current-role",
    question: "What is Tanner's current role?",
    answer:
      "Tanner is an Associate Software Engineer at Best Buy in Minneapolis, MN (Sept. 2026 – Present), focusing on product discovery and recommendation pipelines. He previously engineered AI Discord utilities for Razer and modular backend services for Gen.G Esports' HorangiTCG.",
  },
  {
    id: "contact",
    question: "How can I reach Tanner?",
    answer:
      "Email mrtannercallahan@gmail.com, call (951) 524-8177, connect on LinkedIn, or view his Resume (PDF) directly from the Knowledge Panel.",
  },
  {
    id: "easter-eggs",
    question: "Does this search bar have any hidden Easter eggs?",
    answer:
      "A few. Since this is styled like a developer's search engine, try searching for a classic Google trick, a terminal command, or a nod to Gen.G's trading card game.",
    actions: [
      { label: "whoami", query: "whoami" },
      { label: "horangi", query: "horangi" },
      { label: "askew", query: "askew" },
      { label: "do a barrel roll", query: "do a barrel roll" },
    ],
  },
];

const DEFAULT_FILTER_TERMS = new Set([
  "tanner",
  "callahan",
  "tanner callahan",
  "all",
  "portfolio",
  "resume",
]);

export function detectEasterEgg(query: string): EasterEggKind | null {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (normalized === "do a barrel roll" || normalized === "barrel roll") {
    return "barrel-roll";
  }
  if (normalized === "askew" || normalized === "tilt") {
    return "askew";
  }
  if (
    normalized === "whoami" ||
    normalized === "ls" ||
    normalized === "ping" ||
    normalized === "neofetch"
  ) {
    return "whoami";
  }
  if (
    normalized === "horangi" ||
    normalized === "horangitcg" ||
    normalized === "tcg" ||
    normalized === "card"
  ) {
    return "horangi";
  }
  return null;
}

export const PROFILE: ProfileData = {
  ...portfolioData.profile,
  avatarSrc: GITHUB_AVATAR_URL,
  avatarFallbackSrc: AVATAR_FALLBACK_SRC,
  links: {
    ...portfolioData.profile.links,
    github: `https://github.com/${GITHUB_USERNAME}`,
  },
};

export const SEARCH_RESULTS: SearchResultItem[] =
  portfolioData.results as SearchResultItem[];

export function filterResults(
  query: string,
  category: ResultCategory = "all"
): {
  items: SearchResultItem[];
  isFiltered: boolean;
  timing: string;
  tokens: string[];
  easterEgg: EasterEggKind | null;
} {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, " ");
  const easterEgg = detectEasterEgg(normalized);
  const categoryPool =
    category === "all"
      ? SEARCH_RESULTS
      : SEARCH_RESULTS.filter((item) => item.categories?.includes(category));

  if (
    !normalized ||
    DEFAULT_FILTER_TERMS.has(normalized) ||
    easterEgg === "barrel-roll" ||
    easterEgg === "askew" ||
    easterEgg === "whoami"
  ) {
    return {
      items: categoryPool,
      isFiltered: false,
      timing: "0.02",
      tokens: [],
      easterEgg,
    };
  }

  if (easterEgg === "horangi") {
    const genG = SEARCH_RESULTS.filter((item) => item.id === "gen-g-esports");
    return {
      items: genG.length > 0 ? genG : categoryPool,
      isFiltered: false,
      timing: "0.01",
      tokens: [],
      easterEgg,
    };
  }

  const tokens = normalized.split(" ").filter(Boolean);
  const items = categoryPool.filter((item) => {
    const sitelinkText = item.sitelinks
      ? item.sitelinks
          .map((link) => `${link.label} ${link.subtext ?? ""} ${link.detail}`)
          .join(" ")
      : "";
    const haystack = [
      item.breadcrumb,
      item.title,
      item.summary ?? "",
      ...(item.bullets ?? []),
      ...(item.techTags ?? []),
      sitelinkText,
      ...item.keywords,
    ]
      .join(" ")
      .toLowerCase();

    return tokens.every((token) => haystack.includes(token));
  });

  return { items, isFiltered: true, timing: "0.01", tokens, easterEgg: null };
}
