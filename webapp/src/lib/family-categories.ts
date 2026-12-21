/**
 * Gravitt family fork: the five tracking categories (docs/BUILD_PLAN.md,
 * Phase 8) and the "coming up" deadlines peek (Phase 9).
 *
 * There is no category column. The family's convention is that every
 * calendar title and task title starts with its category, the way the
 * family-calendar-intake skill writes them: "Sports: Connor – practice",
 * "School: Permission slip due", "Dr. appt: Dentist cleaning". Reading the
 * category off the title keeps this fork's database identical to upstream
 * (no migration to carry through upstream merges) and works the same for
 * events typed on the board, synced from Google Calendar or written by
 * Claude through the MCP tools, none of which need to learn a new field.
 *
 * A deadline is something due by a day rather than something that happens
 * at a time: any open task with a due day (a recurring chore counts on the
 * day it next comes round), and any calendar event whose title says it is
 * due ("School: Field trip form due", "Sports: Spring registration deadline").
 *
 * Who drives (Sports and Dr. appts) is a "Driver: Mom" line in the event's
 * description, so it survives a Google round trip too.
 *
 * Pure: no React, no database. e2e/family-categories.spec.ts covers it.
 */

export type CategoryKey = "meals" | "school" | "chores" | "dr" | "sports";

export interface CategoryInfo {
  key: CategoryKey;
  /** The name on screen, and the prefix the skill writes. */
  label: string;
  /** Hex colour for chips, bars and the TV tile. */
  color: string;
  /** Lucide icon name (resolved by the pages, so this file stays pure). */
  icon: "UtensilsCrossed" | "GraduationCap" | "Brush" | "Stethoscope" | "Trophy";
  /** Prefixes accepted before the separator, lower case, longest first. */
  prefixes: readonly string[];
}

export const CATEGORIES: readonly CategoryInfo[] = [
  { key: "meals", label: "Meals", color: "#f59e0b", icon: "UtensilsCrossed", prefixes: ["meals", "meal"] },
  { key: "school", label: "School", color: "#3b82f6", icon: "GraduationCap", prefixes: ["school"] },
  { key: "chores", label: "Chores", color: "#22c55e", icon: "Brush", prefixes: ["chores", "chore"] },
  {
    key: "dr",
    label: "Dr. appts",
    color: "#ef4444",
    icon: "Stethoscope",
    prefixes: ["dr. appts", "dr. appt", "dr appts", "dr appt", "doctor", "dentist", "medical", "dr.", "dr"],
  },
  { key: "sports", label: "Sports", color: "#8b5cf6", icon: "Trophy", prefixes: ["sports", "sport"] },
];

export const CATEGORY_KEYS: readonly CategoryKey[] = CATEGORIES.map((c) => c.key);

const BY_KEY = new Map(CATEGORIES.map((c) => [c.key, c]));

export function categoryInfo(key: CategoryKey): CategoryInfo {
  return BY_KEY.get(key) as CategoryInfo;
}

export function isCategoryKey(value: unknown): value is CategoryKey {
  return typeof value === "string" && BY_KEY.has(value as CategoryKey);
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every prefix of every category, longest first, so "dr. appt" wins over "dr". */
const PREFIX_TABLE: ReadonlyArray<{ prefix: string; key: CategoryKey }> = CATEGORIES
  .flatMap((c) => c.prefixes.map((prefix) => ({ prefix, key: c.key })))
  .sort((a, b) => b.prefix.length - a.prefix.length);

/**
 * "Sports: x", "[Sports] x", "Sports - x", "Sports – x", "Sports | x".
 * The separator is required, so "Dr. Smith checkup" or "School play" is not
 * filed by accident; those stay uncategorised.
 */
const PREFIX_RE = new RegExp(
  `^\\s*(?:\\[\\s*(${PREFIX_TABLE.map((p) => escape(p.prefix)).join("|")})\\s*\\]\\s*[:\\-–—|]?|(${PREFIX_TABLE.map((p) => escape(p.prefix)).join("|")})\\s*[:\\-–—|])\\s*`,
  "i",
);

export interface ParsedTitle {
  category: CategoryKey | null;
  /** The title without its category prefix (the whole title when there is none). */
  rest: string;
}

/** The category a title starts with, and the title without it. */
export function parseCategory(title: string): ParsedTitle {
  const m = PREFIX_RE.exec(title ?? "");
  if (!m) return { category: null, rest: (title ?? "").trim() };
  const word = (m[1] ?? m[2]).toLowerCase();
  const hit = PREFIX_TABLE.find((p) => p.prefix === word);
  const rest = title.slice(m[0].length).trim();
  return { category: hit ? hit.key : null, rest: rest || title.trim() };
}

/** A title with its category prefix, as the skill writes it. */
export function withCategory(key: CategoryKey, rest: string): string {
  return `${categoryInfo(key).label}: ${rest.trim()}`;
}

const DEADLINE_RE = /\b(due|deadline|cut-?off|last day|register by|sign[- ]?up by|pay by|form|fees?|refill|permission slip|rsvp)\b/i;

/** Whether an event title (without its prefix) names something due rather than something happening. */
export function looksLikeDeadline(rest: string): boolean {
  return DEADLINE_RE.test(rest);
}

/** "Driver: Mom" (or "Who drives: Mom", "Drive: Dad") from an event description. */
export function driverOf(description: string | null | undefined): string | null {
  if (!description) return null;
  const m = /(?:^|\n|\.\s)\s*(?:driver|who drives|drive|driving)\s*[:\-–]\s*([^\n.;,]+)/i.exec(description);
  const name = m?.[1]?.trim();
  return name ? name : null;
}

// ---------------------------------------------------------------------------
// Items: events and tasks in one shape, for the category views and the peek.

export interface FamilyItem {
  /** "event:<id>" or "task:<id>". */
  key: string;
  kind: "event" | "task";
  id: string;
  category: CategoryKey | null;
  /** The title without its category prefix. */
  title: string;
  /** The family's day it falls on (an event's first day, a task's due day), YYYY-MM-DD. */
  day: string;
  /** The start as the family's wall time, for a timed event; null otherwise. */
  time: Date | null;
  personId: string | null;
  driver: string | null;
  location: string | null;
  deadline: boolean;
  /** A repeating task (a chore that comes round). */
  recurring: boolean;
}

export interface EventLike {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  person_id?: string | null;
  calendar?: { person_id?: string | null } | null;
}

export interface TaskLike {
  id: string;
  title: string;
  person_id?: string | null;
  recurrence?: string | null;
  completed?: boolean | null;
}

/**
 * An event as an item. `day` and `time` come from the caller, which knows
 * the family's zone (eventLocalFirstDay / toFamilyWall); `matchPerson`
 * names the person a title mentions ("Sports: Connor – practice") when the
 * event itself has none.
 */
export function eventItem(
  event: EventLike,
  day: string,
  time: Date | null,
  matchPerson?: (title: string) => string | null,
): FamilyItem {
  const { category, rest } = parseCategory(event.title);
  return {
    key: `event:${event.id}`,
    kind: "event",
    id: event.id,
    category,
    title: rest,
    day,
    time,
    personId: event.person_id ?? event.calendar?.person_id ?? matchPerson?.(rest) ?? null,
    driver: driverOf(event.description),
    location: event.location?.trim() || null,
    deadline: looksLikeDeadline(rest),
    recurring: false,
  };
}

/**
 * A task as an item, on `dueDay` (todoDueKey's answer; null for a task with
 * no day). A repeating task with no prefix is a chore: that is what the
 * board's repeating tasks are for.
 */
export function taskItem(task: TaskLike, dueDay: string | null, matchPerson?: (title: string) => string | null): FamilyItem | null {
  if (task.completed || !dueDay) return null;
  const parsed = parseCategory(task.title);
  const recurring = !!task.recurrence && task.recurrence !== "once";
  return {
    key: `task:${task.id}`,
    kind: "task",
    id: task.id,
    category: parsed.category ?? (recurring ? "chores" : null),
    title: parsed.rest,
    day: dueDay,
    time: null,
    personId: task.person_id ?? matchPerson?.(parsed.rest) ?? null,
    driver: null,
    location: null,
    deadline: true,
    recurring,
  };
}

const DAY_MS = 86_400_000;
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

/** Whole days from `today` to `day` (negative when it has passed). */
export function daysBetween(today: string, day: string): number {
  return Math.round(dayNumber(day) - dayNumber(today));
}

/** Items sorted by day, then timed ones by time, then title. */
export function sortItems<T extends FamilyItem>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) =>
      a.day.localeCompare(b.day) ||
      (a.time ? a.time.getTime() : -1) - (b.time ? b.time.getTime() : -1) ||
      a.title.localeCompare(b.title),
  );
}

// ---------------------------------------------------------------------------
// The peek.

export const PEEK_DAYS = 14;

export type PeekGroupKey = "overdue" | "thisWeek" | "nextWeek";

export const PEEK_GROUPS: ReadonlyArray<{ key: PeekGroupKey; label: string }> = [
  { key: "overdue", label: "Overdue" },
  { key: "thisWeek", label: "This week" },
  { key: "nextWeek", label: "Next week" },
];

export type PeekGroups = Record<PeekGroupKey, FamilyItem[]>;

/**
 * The deadlines due in the next PEEK_DAYS days (today counts as day 0, so
 * days 0-13), and those already overdue, grouped: Overdue (before today),
 * This week (days 0-6), Next week (days 7-13). Only deadlines: an event that
 * merely happens is on the calendar, not in the peek. `overdueFrom` limits
 * how far back an overdue item is still shown (default 30 days), so a task
 * forgotten in March does not sit on the TV forever.
 */
export function peekGroups(items: readonly FamilyItem[], today: string, overdueFrom = 30): PeekGroups {
  const out: PeekGroups = { overdue: [], thisWeek: [], nextWeek: [] };
  for (const item of sortItems(items)) {
    if (!item.deadline) continue;
    const d = daysBetween(today, item.day);
    if (d < 0) {
      // A past event is over, not overdue: only tasks can be left undone.
      if (item.kind === "task" && -d <= overdueFrom) out.overdue.push(item);
    } else if (d < 7) out.thisWeek.push(item);
    else if (d < PEEK_DAYS) out.nextWeek.push(item);
  }
  return out;
}

/** "Today", "Tomorrow", "In 5 days", "2 days late", for a chip. */
export function whenLabel(today: string, day: string): string {
  const d = daysBetween(today, day);
  if (d < -1) return `${-d} days late`;
  if (d === -1) return "1 day late";
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  return `In ${d} days`;
}

/** Items of one category (or every item when `key` is null), sorted. */
export function itemsIn<T extends FamilyItem>(items: readonly T[], key: CategoryKey | null): T[] {
  return sortItems(key ? items.filter((i) => i.category === key) : items);
}

/** How many items each category has, for the tabs. */
export function countByCategory(items: readonly FamilyItem[]): Record<CategoryKey, number> {
  const out = Object.fromEntries(CATEGORY_KEYS.map((k) => [k, 0])) as Record<CategoryKey, number>;
  for (const i of items) if (i.category) out[i.category] += 1;
  return out;
}
