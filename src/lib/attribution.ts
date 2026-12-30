// Parse the image manifest table in ATTRIBUTION.md. Pure: takes the file's text.

/**
 * attributionId for a case whose image has not been licensed yet. Allowed while building;
 * the viewer shows an "Image pending license check" panel and `npm run check:launch` lists
 * every case still carrying it.
 */
export const PLACEHOLDER_ATTRIBUTION = "placeholder-do-not-ship";

/** Per-case placeholder marker used by content drafts: "pending-<case-id>". Same meaning as PLACEHOLDER_ATTRIBUTION. */
export const PENDING_ATTRIBUTION_PREFIX = "pending-";

/** True for any image marker that means "not licensed yet, show the pending panel". */
export function isPlaceholderAttribution(id: string): boolean {
  return id === PLACEHOLDER_ATTRIBUTION || id.startsWith(PENDING_ATTRIBUTION_PREFIX);
}

export interface AttributionRow {
  attributionId: string;
  /** The App file cell as written. */
  file: string;
  /** Every file the row covers: one path, or several comma-separated paths (views cropped from one figure). */
  files: string[];
  title: string;
  author: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
  changes: string;
  reviewer: string;
  dateVerified: string;
}

export function parseAttribution(markdown: string): AttributionRow[] {
  const rows: AttributionRow[] = [];
  for (const line of markdown.split("\n")) {
    const t = line.trim();
    if (!t.startsWith("| attr-")) continue;
    const cells = t.slice(1, t.endsWith("|") ? -1 : undefined).split("|").map((c) => c.trim());
    if (cells.length < 10) continue;
    const [attributionId, file, title, author, sourceUrl, license, licenseUrl, changes, reviewer, dateVerified] =
      cells;
    const files = file.split(",").map((f) => f.trim()).filter(Boolean);
    rows.push({ attributionId, file, files, title, author, sourceUrl, license, licenseUrl, changes, reviewer, dateVerified });
  }
  return rows;
}

/** License cell for meshes we made ourselves (LICENSE-SCOPE.md). It is not a license to use them, so it has no link. */
export const OWN_LICENSE = "All rights reserved";

/** Credit line in the format ATTRIBUTION.md asks for on the image / reveal screen. */
export function creditLine(r: AttributionRow): string {
  if (r.license === OWN_LICENSE) return `"${r.title}" by ${r.author}. ${r.license}. Source: ${r.sourceUrl}. Changes: ${r.changes}.`;
  return `"${r.title}" by ${r.author}, via ${r.sourceUrl}, licensed under ${r.license} (${r.licenseUrl}). Changes: ${r.changes}.`;
}
