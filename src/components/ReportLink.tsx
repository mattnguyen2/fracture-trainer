import { reportHref } from "@/lib/report";

/** Opens the user's own email app with a prefilled report. */
export function ReportLink({ caseId }: { caseId?: string }) {
  return (
    <p className="text-sm text-muted">
      <a href={reportHref(caseId)} className="inline-flex min-h-11 items-center underline underline-offset-2">
        Report a problem
      </a>
      <span className="block text-xs">Opens your email app. Do not include patient information.</span>
    </p>
  );
}
