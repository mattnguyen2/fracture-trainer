"use client";

import { Analytics } from "@vercel/analytics/next";
import { pageViewOnly } from "@/lib/analytics";

/**
 * Vercel Web Analytics, page views only. Offline or blocked, its script simply does not load or
 * send; nothing in the app waits on it.
 */
export function PageViews() {
  return <Analytics beforeSend={pageViewOnly} />;
}
