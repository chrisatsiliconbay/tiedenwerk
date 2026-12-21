"use client";

import { useLocale } from "next-intl";
import { useFamilyStore } from "@/stores/family-store";
import { familySignName } from "@/lib/family-sign";
import { cn } from "@/lib/utils";

/** Twelve rays around a disc, drawn here; tampabay.css shows it on that palette only. */
function Sun() {
  return (
    <svg viewBox="-12 -12 24 24" className="family-sign-sun size-9 shrink-0 lg:size-11" fill="currentColor" aria-hidden="true">
      <circle r="5" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M-1.1 -6.6 L0 -11.5 L1.1 -6.6 Z" transform={`rotate(${i * 30})`} />
      ))}
    </svg>
  );
}

/**
 * Gravitt family fork: the family's name on the built-in Home, as set in
 * Settings (renaming it there renames it here). A landscape screen has it in
 * the empty corner beside the clock, where it takes no height from the
 * widgets; portrait and narrow screens have it centred above the clock. From
 * lg up a pinned note stands beside the clock (`note`), so there the name goes
 * above the clock too, taking the clock's step to the right (`className`).
 * The placing is in tampabay.css.
 */
export function FamilyNameSign({ note, className }: { note: boolean; className?: string }) {
  const locale = useLocale();
  const name = familySignName(useFamilyStore((s) => s.family?.name), locale);
  if (!name) return null;
  return (
    <div
      data-testid="family-name-sign"
      data-note={note ? "" : undefined}
      className={cn("family-sign mb-4 flex max-w-full items-center justify-center gap-3 md:pt-4 portrait:md:col-span-2", className)}
    >
      <Sun />
      <div className="min-w-0">
        <p className="font-display text-2xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] lg:text-4xl">{name}</p>
        <div className="family-sign-bar mt-1.5 h-1 w-16 rounded-full bg-primary" aria-hidden="true" />
      </div>
    </div>
  );
}
