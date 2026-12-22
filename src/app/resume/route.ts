import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const PDF_HEADERS: HeadersInit = {
  "Content-Type": "application/pdf",
  "Content-Disposition": 'inline; filename="Tanner_Callahan_Resume.pdf"',
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
};

function normalizeResumeUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return null;

    // Convert standard GitHub blob/raw links to raw.githubusercontent.com
    if (parsed.hostname === "github.com") {
      const match = parsed.pathname.match(
        /^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/
      );
      if (match) {
        const [, owner, repo, rest] = match;
        return `https://raw.githubusercontent.com/${owner}/${repo}/${rest}`;
      }
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

function isPdfBuffer(buffer: Buffer): boolean {
  return (
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  );
}

export async function GET(): Promise<Response> {
  const configuredUrl = process.env.RESUME_PDF_URL;
  const targetUrl = configuredUrl ? normalizeResumeUrl(configuredUrl) : null;

  if (targetUrl) {
    try {
      const headers: HeadersInit = process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {};

      const upstream = await fetch(targetUrl, {
        headers,
        next: { revalidate: 300 },
      });

      if (upstream.ok) {
        const arrayBuffer = await upstream.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        if (isPdfBuffer(buffer)) {
          return new Response(new Uint8Array(buffer), {
            status: 200,
            headers: PDF_HEADERS,
          });
        }
      }
    } catch {
      // Fall back to local public/resume.pdf below.
    }
  }

  try {
    const fallbackPath = path.join(process.cwd(), "public", "resume.pdf");
    const fallbackBuffer = await readFile(fallbackPath);
    return new Response(new Uint8Array(fallbackBuffer), {
      status: 200,
      headers: {
        ...PDF_HEADERS,
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return new Response("Resume PDF not found.", { status: 404 });
  }
}
