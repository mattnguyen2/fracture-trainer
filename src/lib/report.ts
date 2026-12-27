import { APP_NAME } from "@/lib/brand";

/** The one place the address lives. Placeholder: Mathew must create or confirm this inbox before launch (DECISIONS.md, 2026-12-26). */
export const REPORT_EMAIL = "fracturely.feedback@gmail.com";

/** Prefilled email: what was on screen and the app version, nothing about the user. No id = the credits page. */
export function reportHref(caseId?: string): string {
  const subject = `${APP_NAME} problem: ${caseId ?? "image and model credits"}`;
  const body = [
    "What is wrong?",
    "",
    "",
    "Please do not include patient information.",
    "",
    caseId ? `Case ID: ${caseId}` : "Page: Image and 3D model credits",
    `App version: ${process.env.SW_VERSION ?? "dev"}`,
  ].join("\r\n");
  return `mailto:${REPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
