import {
  CATEGORIES,
  categoryInfo,
  daysBetween,
  PEEK_DAYS,
  sortItems,
  type CategoryKey,
  type FamilyItem,
} from "@/lib/family-categories";
import { addDays } from "@/lib/local-date";

/**
 * Gravitt family fork (docs/BUILD_PLAN.md, Phase 5): what the daily summary
 * says. Today, tomorrow, and the deadlines coming up, by category, from the
 * same FamilyItems /categories and /coming-up show.
 *
 * Pure: no database, no clock. e2e/daily-summary.spec.ts covers it.
 */

/** A FamilyItem with what an email needs and a page looks up elsewhere. */
export interface SummaryItem extends FamilyItem {
  /** The last day it covers: later than `day` for an event over several days. */
  lastDay: string;
  /** Whose it is, by name. */
  person: string | null;
}

export interface SummaryDay {
  day: string;
  events: SummaryItem[];
  tasks: SummaryItem[];
}

export interface DeadlineGroup {
  key: CategoryKey | "other";
  label: string;
  items: SummaryItem[];
}

export interface DailySummary {
  familyName: string;
  today: SummaryDay;
  tomorrow: SummaryDay;
  /** Overdue tasks, and what is due from the day after tomorrow on. */
  comingUp: DeadlineGroup[];
}

/** How far back an undone task is still listed as overdue, as on /coming-up. */
export const OVERDUE_DAYS = 30;
/** The colour of what has no category. */
export const OTHER_COLOR = "#64748b";

/** A sports or doctor's event that nobody is down to drive to. */
export function needsDriver(item: FamilyItem): boolean {
  return item.kind === "event" && !item.deadline && !item.driver && (item.category === "sports" || item.category === "dr");
}

function dayOf(items: readonly SummaryItem[], day: string): SummaryDay {
  const events = items.filter((i) => i.kind === "event" && i.day <= day && i.lastDay >= day);
  // One that began on an earlier day has no start time today: with the all-day ones.
  const running = events.map((i) => (i.day < day ? { ...i, day, time: null } : i));
  return {
    day,
    events: sortItems(running),
    tasks: sortItems(items.filter((i) => i.kind === "task" && i.day === day)),
  };
}

export function buildDailySummary(items: readonly SummaryItem[], today: string, familyName: string): DailySummary {
  const due = sortItems(items).filter((i) => {
    if (!i.deadline) return false;
    const d = daysBetween(today, i.day);
    // A past event is over, not overdue; today and tomorrow have their own lists.
    if (d < 0) return i.kind === "task" && -d <= OVERDUE_DAYS;
    return d >= 2 && d < PEEK_DAYS;
  });
  const groups: DeadlineGroup[] = [
    ...CATEGORIES.map((c) => ({
      key: c.key,
      label: categoryInfo(c.key).label,
      items: due.filter((i) => i.category === c.key),
    })),
    { key: "other" as const, label: "Other", items: due.filter((i) => !i.category) },
  ];
  return {
    familyName,
    today: dayOf(items, today),
    tomorrow: dayOf(items, addDays(today, 1)),
    comingUp: groups.filter((g) => g.items.length > 0),
  };
}
