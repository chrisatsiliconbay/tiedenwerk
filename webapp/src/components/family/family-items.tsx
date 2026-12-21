"use client";

import { format } from "date-fns";
import { Brush, Car, GraduationCap, MapPin, Stethoscope, Tag, Trophy, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { PersonAvatar } from "@/components/person-avatar";
import { cn } from "@/lib/utils";
import { categoryInfo, whenLabel, type CategoryInfo, type CategoryKey, type FamilyItem } from "@/lib/family-categories";
import type { Person } from "@/types/database";

/**
 * Gravitt family fork: the pieces /categories and /coming-up draw with.
 * English only, like the rest of the fork's own screens; upstream's
 * catalogs stay untouched apart from the two nav labels.
 */

const ICONS: Record<CategoryInfo["icon"], LucideIcon> = { UtensilsCrossed, GraduationCap, Brush, Stethoscope, Trophy };

export function CategoryIcon({ category, className }: { category: CategoryKey | null; className?: string }) {
  const Icon = category ? ICONS[categoryInfo(category).icon] : Tag;
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}

/** A coloured chip with the category's icon and name. */
export function CategoryChip({ category, large }: { category: CategoryKey | null; large?: boolean }) {
  const info = category ? categoryInfo(category) : null;
  const color = info?.color ?? "#64748b";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-medium",
        large ? "text-lg" : "text-xs",
      )}
      style={{ backgroundColor: `${color}22`, color }}
    >
      <CategoryIcon category={category} className={large ? "size-5" : "size-3.5"} />
      {info?.label ?? "Other"}
    </span>
  );
}

/** "Today", "Tomorrow", "In 3 days", "2 days late": red when late, amber today. */
export function WhenChip({ today, day, large }: { today: string; day: string; large?: boolean }) {
  const label = whenLabel(today, day);
  const tone = day < today
    ? "bg-destructive/15 text-destructive"
    : day === today
      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
      : "bg-muted text-muted-foreground";
  return (
    <span className={cn("shrink-0 rounded-full px-2 py-0.5 font-medium tabular-nums", large ? "text-lg" : "text-xs", tone)}>
      {label}
    </span>
  );
}

/**
 * One event or task: the category's colour as a bar, the title, when, who
 * it is for (avatar), who drives and where. `large` is the TV's 10-foot size.
 */
export function FamilyItemRow({
  item,
  person,
  today,
  showCategory = true,
  showDay = true,
  large = false,
}: {
  item: FamilyItem;
  person?: Person;
  today: string;
  showCategory?: boolean;
  showDay?: boolean;
  large?: boolean;
}) {
  const color = item.category ? categoryInfo(item.category).color : "#64748b";
  const day = new Date(`${item.day}T00:00:00`);
  const when = [
    showDay ? format(day, "EEE, MMM d") : null,
    item.time ? format(item.time, "h:mm a") : null,
  ].filter(Boolean).join(" · ");
  return (
    <li
      tabIndex={large ? 0 : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl border border-border/70 bg-card py-2 pl-0 pr-3 outline-none",
        large && "gap-4 py-3 pr-4 focus-visible:ring-4 focus-visible:ring-primary",
      )}
      data-testid="family-item"
    >
      <span aria-hidden="true" className={cn("self-stretch rounded-l-xl", large ? "w-2" : "w-1.5")} style={{ backgroundColor: color }} />
      {person ? (
        <PersonAvatar name={person.name} color={person.color} avatarUrl={person.avatar_url} size={large ? 48 : 32} />
      ) : (
        <span
          className={cn("inline-flex shrink-0 items-center justify-center rounded-full", large ? "size-12" : "size-8")}
          style={{ backgroundColor: `${color}22`, color }}
        >
          <CategoryIcon category={item.category} className={large ? "size-6" : "size-4"} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className={cn("break-words font-medium leading-snug", large ? "text-2xl" : "text-base")}>{item.title}</p>
        <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-0.5 text-muted-foreground", large ? "text-lg" : "text-sm")}>
          {when && <span>{when}</span>}
          {item.kind === "task" && <span>{item.recurring ? "Repeating task" : "Task"}</span>}
          {item.driver && (
            <span className="inline-flex items-center gap-1">
              <Car className={large ? "size-5" : "size-3.5"} aria-hidden="true" /> {item.driver} drives
            </span>
          )}
          {item.location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className={large ? "size-5" : "size-3.5"} aria-hidden="true" />
              <span className="truncate">{item.location}</span>
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {showCategory && <CategoryChip category={item.category} large={large} />}
        {item.deadline && <WhenChip today={today} day={item.day} large={large} />}
      </div>
    </li>
  );
}

/** Placeholder rows while the calendar loads. */
export function ItemsSkeleton({ rows = 3, large = false }: { rows?: number; large?: boolean }) {
  return (
    <div className="space-y-2" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cn("animate-pulse rounded-xl bg-muted", large ? "h-20" : "h-14")} />
      ))}
    </div>
  );
}
