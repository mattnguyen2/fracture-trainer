"use client";

import { useEffect } from "react";
import { onCaseKey } from "@/lib/caseKeys";

/** Keyboard on every case screen (src/lib/caseKeys.ts). Once, in the root layout. */
export function CaseKeys() {
  useEffect(() => {
    document.addEventListener("keydown", onCaseKey);
    return () => document.removeEventListener("keydown", onCaseKey);
  }, []);
  return null;
}
