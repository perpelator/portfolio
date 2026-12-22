#!/usr/bin/env node
/**
 * Sync LinkedIn Data Export CSVs into src/data/portfolio-data.json.
 * Zero external dependencies — pure Node.js ESM.
 *
 * Usage:
 *   npm run sync:linkedin
 *   npm run sync:linkedin -- ./path/to/linkedin-export
 *   npm run sync:linkedin -- ./path/to/linkedin-export --dry-run
 *
 * How to export from LinkedIn:
 *   Settings & Privacy -> Data privacy -> Get a copy of your data
 *   Select: Profile, Positions, Education, Certifications, Skills (optional)
 *   Unzip into ./linkedin-export/ at the root of this repo.
 */

import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const dirArg = args.find((arg) => !arg.startsWith("--"));
const exportDir = path.resolve(process.cwd(), dirArg || "linkedin-export");
const dataPath = path.resolve(process.cwd(), "src/data/portfolio-data.json");

function parseCsv(content) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  // Strip UTF-8 BOM if present.
  const input = content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows
    .slice(1)
    .filter((r) => r.some((cell) => cell.length > 0))
    .map((r) => {
      const obj = {};
      headers.forEach((header, idx) => {
        obj[header] = r[idx] ?? "";
      });
      return obj;
    });
}

function readCsvIfExists(dir, filename) {
  const fullPath = path.join(dir, filename);
  if (!fs.existsSync(fullPath)) return null;
  return parseCsv(fs.readFileSync(fullPath, "utf8"));
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function splitBullets(description) {
  if (!description) return [];
  return description
    .split(/\r?\n+/)
    .map((line) => line.replace(/^[\s•\-*]+/, "").trim())
    .filter(Boolean);
}

function formatDateRange(start, end) {
  const cleanStart = (start || "").trim();
  const cleanEnd = (end || "").trim() || "Present";
  if (!cleanStart) return "";
  return `${cleanStart} – ${cleanEnd}`;
}

function upsertQuickFact(quickFacts, label, value) {
  const idx = quickFacts.findIndex(
    (f) => f.label.toLowerCase() === label.toLowerCase()
  );
  if (idx >= 0) {
    quickFacts[idx] = { ...quickFacts[idx], value };
  } else {
    quickFacts.push({ label, value });
  }
}

function extractYear(dateStr) {
  const match = (dateStr || "").match(/\b(19|20)\d{2}\b/);
  return match ? match[0] : "";
}

if (!fs.existsSync(exportDir)) {
  console.log(`\nNo LinkedIn export folder found at: ${exportDir}\n`);
  console.log("To sync your profile from LinkedIn:");
  console.log("  1. Go to LinkedIn -> Settings & Privacy -> Data privacy -> Get a copy of your data");
  console.log("  2. Export Profile, Positions, Education, Certifications, and Skills");
  console.log("  3. Unzip the files into ./linkedin-export/");
  console.log("  4. Run: npm run sync:linkedin  (add -- --dry-run to preview)\n");
  process.exit(0);
}

if (!fs.existsSync(dataPath)) {
  console.error(`Missing portfolio data file: ${dataPath}`);
  process.exit(1);
}

const existing = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const existingById = new Map(existing.results.map((item) => [item.id, item]));
const changes = [];

// 1. Profile.csv
const profileRows = readCsvIfExists(exportDir, "Profile.csv");
if (profileRows && profileRows.length > 0) {
  const p = profileRows[0];
  const fullName = [p["First Name"], p["Last Name"]].filter(Boolean).join(" ").trim();
  if (fullName && fullName !== existing.profile.name) {
    existing.profile.name = fullName;
    changes.push(`Profile name -> ${fullName}`);
  }
  const headline = (p["Headline"] || "").trim();
  const geo = (p["Geo Location"] || "").trim();
  if (headline || geo) {
    const nextSubtitle = [headline, geo].filter(Boolean).join(" • ");
    if (nextSubtitle && nextSubtitle !== existing.profile.subtitle) {
      existing.profile.subtitle = nextSubtitle;
      changes.push(`Profile subtitle -> ${nextSubtitle}`);
    }
  }
  const summary = (p["Summary"] || "").trim();
  if (summary && summary !== existing.profile.summary) {
    existing.profile.summary = summary;
    changes.push("Profile summary updated");
  }
}

// 2. Positions.csv (preserve custom sitelinks, techTags, brandAccent, keywords)
const positionRows = readCsvIfExists(exportDir, "Positions.csv");
const updatedResults = [];
const matchedIds = new Set();

if (positionRows && positionRows.length > 0) {
  // Prefer most recent first; LinkedIn exports usually order newest-first.
  for (const pos of positionRows) {
    const company = (pos["Company Name"] || "").trim();
    const role = (pos["Title"] || "").trim();
    if (!company && !role) continue;

    const baseId = slugify(company);
    const isInternRole = role.toLowerCase().includes("intern");
    let id = baseId;
    if (isInternRole && existingById.has(`${baseId}-intern`)) {
      id = `${baseId}-intern`;
    } else if (matchedIds.has(id)) {
      id = isInternRole ? `${baseId}-intern` : `${baseId}-${slugify(role)}`;
    }
    const prev = existingById.get(id);
    const range = formatDateRange(pos["Started On"], pos["Finished On"]);
    const title = [
      company && role ? `${company} — ${role}` : company || role,
      range ? `(${range})` : "",
    ]
      .filter(Boolean)
      .join(" ");

    const rawBullets = splitBullets(pos["Description"]);
    const summary = rawBullets[0] || prev?.summary || "";
    const bullets = rawBullets.length > 1 ? rawBullets.slice(1) : prev?.bullets;

    const merged = {
      id,
      breadcrumb: prev?.breadcrumb || `tannercallahan.com › experience › ${id}`,
      title,
      ...(summary ? { summary } : {}),
      ...(bullets && bullets.length > 0 ? { bullets } : {}),
      ...(prev?.categories ? { categories: prev.categories } : { categories: ["experience"] }),
      ...(prev?.isCurrent || !(pos["Finished On"] || "").trim() ? { isCurrent: !(pos["Finished On"] || "").trim() } : {}),
      ...(prev?.techTags ? { techTags: prev.techTags } : {}),
      ...(prev?.sitelinks ? { sitelinks: prev.sitelinks } : {}),
      keywords: Array.from(
        new Set([
          ...(prev?.keywords || []),
          company.toLowerCase(),
          ...role.toLowerCase().split(/\s+/).filter((w) => w.length > 2),
        ])
      ),
    };

    updatedResults.push(merged);
    matchedIds.add(id);
    if (!prev) {
      changes.push(`Added position: ${title}`);
    } else if (prev.title !== title || prev.summary !== summary) {
      changes.push(`Updated position: ${title}`);
    }
  }

  // Update "Current" quick fact from first active role.
  const currentPos = positionRows.find(
    (pos) => !(pos["Finished On"] || "").trim()
  ) || positionRows[0];
  if (currentPos && currentPos["Title"] && currentPos["Company Name"]) {
    const nextCurrent = `${currentPos["Title"]} @ ${currentPos["Company Name"]}`;
    upsertQuickFact(existing.profile.quickFacts, "Current", nextCurrent);
    changes.push(`Quick Fact [Current] -> ${nextCurrent}`);
  }
}

// 3. Education.csv + Certifications.csv
const educationRows = readCsvIfExists(exportDir, "Education.csv");
const certRows = readCsvIfExists(exportDir, "Certifications.csv");

if (educationRows && educationRows.length > 0) {
  const bySchool = new Map();
  for (const edu of educationRows) {
    const school = (edu["School Name"] || "").trim();
    if (!school) continue;
    if (!bySchool.has(school)) bySchool.set(school, []);
    bySchool.get(school).push(edu);
  }

  for (const [school, rows] of bySchool.entries()) {
    const id = slugify(school);
    const prev = existingById.get(id);
    const years = rows
      .flatMap((r) => [extractYear(r["Start Date"]), extractYear(r["End Date"])])
      .filter(Boolean)
      .sort();
    const yearSpan =
      years.length >= 2
        ? `${years[0]} – ${years[years.length - 1]}`
        : years[0] || "";
    const degreeLabel = rows
      .map((r) => (r["Degree Name"] || "").trim())
      .filter(Boolean)
      .join(" & ");

    const eduBullets = rows.map((r) => {
      const deg = (r["Degree Name"] || "").trim();
      const end = (r["End Date"] || "").trim();
      const notes = (r["Notes"] || r["Activities"] || "").trim();
      const head = [deg, end ? `(${end})` : ""].filter(Boolean).join(" ");
      return notes ? `${head} — ${notes}` : head;
    }).filter(Boolean);

    if (certRows && certRows.length > 0 && bySchool.size === 1) {
      const certList = certRows
        .map((c) => {
          const name = (c["Name"] || "").trim();
          const auth = (c["Authority"] || "").trim();
          return auth ? `${name} (${auth})` : name;
        })
        .filter(Boolean)
        .join(", ");
      if (certList) {
        eduBullets.push(`Certifications: ${certList}.`);
      }
    }

    const title = [
      degreeLabel ? `${school} — ${degreeLabel}` : school,
      yearSpan ? `(${yearSpan})` : "",
    ]
      .filter(Boolean)
      .join(" ");

    updatedResults.push({
      id,
      breadcrumb: prev?.breadcrumb || `tannercallahan.com › education › ${id}`,
      title,
      categories: prev?.categories || ["education"],
      bullets: eduBullets.length > 0 ? eduBullets : prev?.bullets,
      keywords: Array.from(
        new Set([
          ...(prev?.keywords || []),
          "education",
          school.toLowerCase(),
        ])
      ),
    });
    matchedIds.add(id);
    changes.push(`${prev ? "Updated" : "Added"} education: ${title}`);

    const firstRow = rows[0];
    const quickEdu = [
      school,
      degreeLabel ? `${degreeLabel}${years.length ? ` (${years[years.length - 1]})` : ""}` : "",
    ]
      .filter(Boolean)
      .join(" — ");
    if (quickEdu) {
      upsertQuickFact(existing.profile.quickFacts, "Education", quickEdu);
    }
    void firstRow;
  }
}

// 4. Optional Skills.csv -> append top skills as keywords on Focus quick fact summary log
const skillRows = readCsvIfExists(exportDir, "Skills.csv");
if (skillRows && skillRows.length > 0) {
  const skills = skillRows.map((s) => (s["Name"] || "").trim()).filter(Boolean);
  if (skills.length > 0) {
    changes.push(`Read ${skills.length} skills from Skills.csv (top: ${skills.slice(0, 5).join(", ")})`);
  }
}

// Preserve any unmatched existing entries (e.g., education if Education.csv wasn't included).
if (updatedResults.length > 0) {
  for (const prev of existing.results) {
    if (!matchedIds.has(prev.id)) {
      updatedResults.push(prev);
    }
  }
  existing.results = updatedResults;
}

if (changes.length === 0) {
  console.log("No matching changes detected in LinkedIn export.");
  process.exit(0);
}

console.log(`${dryRun ? "[DRY RUN] " : ""}LinkedIn sync summary (${exportDir}):`);
for (const line of changes) {
  console.log(`  - ${line}`);
}

if (!dryRun) {
  fs.writeFileSync(dataPath, `${JSON.stringify(existing, null, 2)}\n`, "utf8");
  console.log(`\nUpdated ${path.relative(process.cwd(), dataPath)}`);
  console.log("Next: run `npm run build` or push to GitHub to redeploy on Vercel.");
} else {
  console.log("\nDry run complete — no files were written.");
}
