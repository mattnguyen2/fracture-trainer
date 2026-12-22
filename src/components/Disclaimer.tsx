import Link from "next/link";

/** Required on every screen (CLAUDE.md rule 1). Rendered once in the root layout. */
export function Disclaimer() {
  return (
    <footer className="mt-auto border-t border-zinc-800 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs leading-relaxed text-zinc-400">
      <p>
        Educational tool built by a medical student. Not for clinical use. Cases from public sources, cited.
      </p>
      <p className="mt-1">Page views are counted anonymously, without cookies. Your answers and progress stay on this device.</p>
      <p>
        <Link href="/attribution" className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-zinc-200">
          Image credits and licenses
        </Link>
      </p>
    </footer>
  );
}
