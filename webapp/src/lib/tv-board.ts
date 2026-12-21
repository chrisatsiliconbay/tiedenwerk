/**
 * Gravitt family fork (docs/BUILD_PLAN.md, Phase 4): the living-room TV
 * board at /tv. Pure parts: which tiles there are, how the remote's arrow
 * keys move between them, what each tile lists, and the idle rotation.
 * e2e/tv-board.spec.ts covers it.
 */

import { daysBetween, peekGroups, sortItems, type FamilyItem, type PeekGroups } from "@/lib/family-categories";

export type TvTile = "today" | "week" | "tasks" | "comingUp";

/** Left to right, top to bottom, as the 2x2 grid draws them. */
export const TV_TILES: readonly TvTile[] = ["today", "week", "tasks", "comingUp"];
export const TV_COLUMNS = 2;

export const TV_TILE_TITLES: Record<TvTile, string> = {
  today: "Today",
  week: "This week",
  tasks: "Tasks",
  comingUp: "Coming up",
};

export function isTvTile(value: unknown): value is TvTile {
  return typeof value === "string" && (TV_TILES as readonly string[]).includes(value);
}

export type Arrow = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

/**
 * Where focus goes from tile `index` on an arrow press, in a grid of
 * `columns` with `count` tiles. It stops at the edges rather than wrapping,
 * so a press that goes nowhere is visibly nothing.
 */
export function moveFocus(index: number, key: Arrow, count: number = TV_TILES.length, columns: number = TV_COLUMNS): number {
  const row = Math.floor(index / columns);
  const col = index % columns;
  let next = index;
  if (key === "ArrowLeft" && col > 0) next = index - 1;
  if (key === "ArrowRight" && col < columns - 1 && index + 1 < count) next = index + 1;
  if (key === "ArrowUp" && row > 0) next = index - columns;
  if (key === "ArrowDown" && index + columns < count) next = index + columns;
  return next;
}

/** The key names a remote, a keyboard or Android's WebView send for "go back". */
export function isBackKey(key: string): boolean {
  return key === "Escape" || key === "Backspace" || key === "GoBack" || key === "BrowserBack";
}

/** OK on the remote is Enter in the WebView; Space too, for a keyboard. */
export function isOkKey(key: string): boolean {
  return key === "Enter" || key === " " || key === "Select";
}

export interface TvLists {
  /** Events today, timed ones by time (all-day first). */
  today: FamilyItem[];
  /** Events of the next six days, by day. */
  week: Array<{ day: string; items: FamilyItem[] }>;
  /** Open tasks due today or overdue. */
  tasks: FamilyItem[];
  /** The deadlines peek: Overdue / This week / Next week. */
  comingUp: PeekGroups;
}

/** What each tile shows, from the family's items (lib/family-categories.ts). */
export function tvLists(items: readonly FamilyItem[], today: string): TvLists {
  const sorted = sortItems(items);
  const events = sorted.filter((i) => i.kind === "event");
  const week = new Map<string, FamilyItem[]>();
  for (const e of events) {
    const d = daysBetween(today, e.day);
    if (d >= 1 && d <= 6) week.set(e.day, [...(week.get(e.day) ?? []), e]);
  }
  return {
    today: events.filter((e) => e.day === today),
    week: [...week.entries()].map(([day, list]) => ({ day, items: list })),
    tasks: sorted.filter((i) => i.kind === "task" && i.day <= today && daysBetween(today, i.day) >= -30),
    comingUp: peekGroups(items, today),
  };
}

/** How long nobody touches the remote before the board starts rotating. */
export const TV_IDLE_MS = 2 * 60_000;
/** How long each view is shown while rotating. */
export const TV_ROTATE_MS = 20_000;

/**
 * The rotation while idle: the whole board, then each tile full screen, then
 * the board again. `null` is the board; a tile is that tile opened.
 */
export const TV_ROTATION: ReadonlyArray<TvTile | null> = [null, ...TV_TILES];

export function nextInRotation(current: TvTile | null): TvTile | null {
  const i = TV_ROTATION.indexOf(current);
  return TV_ROTATION[(i + 1) % TV_ROTATION.length];
}
