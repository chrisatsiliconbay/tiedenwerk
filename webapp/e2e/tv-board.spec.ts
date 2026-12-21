import { expect, test } from "@playwright/test";
import { eventItem, taskItem, type FamilyItem } from "../src/lib/family-categories";
import { isBackKey, isOkKey, moveFocus, nextInRotation, tvLists, TV_TILES } from "../src/lib/tv-board";

/**
 * Gravitt family fork (lib/tv-board.ts): the TV board's remote, its tiles'
 * lists and the idle rotation. Pure, no stack.
 */

test.describe("the remote moves the focus around the 2x2 grid", () => {
  // 0 today | 1 week
  // 2 tasks | 3 comingUp
  test("arrows move one tile, and stop at the edges", () => {
    expect(moveFocus(0, "ArrowRight")).toBe(1);
    expect(moveFocus(0, "ArrowDown")).toBe(2);
    expect(moveFocus(3, "ArrowUp")).toBe(1);
    expect(moveFocus(3, "ArrowLeft")).toBe(2);
    expect(moveFocus(0, "ArrowLeft")).toBe(0);
    expect(moveFocus(0, "ArrowUp")).toBe(0);
    expect(moveFocus(1, "ArrowRight")).toBe(1);
    expect(moveFocus(3, "ArrowDown")).toBe(3);
  });

  test("a grid with a missing last tile never moves onto it", () => {
    expect(moveFocus(1, "ArrowDown", 3)).toBe(1);
    expect(moveFocus(2, "ArrowRight", 3)).toBe(2);
  });

  test("OK and Back from a remote, a keyboard or the WebView", () => {
    for (const k of ["Enter", " ", "Select"]) expect(isOkKey(k)).toBe(true);
    for (const k of ["Escape", "Backspace", "GoBack", "BrowserBack"]) expect(isBackKey(k)).toBe(true);
    expect(isOkKey("ArrowUp")).toBe(false);
    expect(isBackKey("Enter")).toBe(false);
  });
});

test("the rotation goes board, each tile, board again", () => {
  const seen: Array<string | null> = [];
  let at: (typeof TV_TILES)[number] | null = null;
  for (let i = 0; i < 6; i++) {
    at = nextInRotation(at);
    seen.push(at);
  }
  expect(seen).toEqual(["today", "week", "tasks", "comingUp", null, "today"]);
});

test.describe("what each tile lists", () => {
  const today = "2026-12-21";
  const ev = (id: string, title: string, day: string, hhmm?: string) =>
    eventItem({ id, title }, day, hhmm ? new Date(`${day}T${hhmm}:00`) : null);
  const items = [
    ev("late-practice", "Sports: Connor – practice", today, "16:00"),
    ev("early-practice", "Sports: Connor – lift", today, "10:00"),
    ev("all-day", "School: No school", today),
    ev("tomorrow", "Dr. appts: Dentist", "2026-12-22", "09:00"),
    ev("sat", "Sports: Game", "2026-12-26", "11:00"),
    ev("too-far", "Sports: Tournament", "2026-12-28", "08:00"),
    taskItem({ id: "slip", title: "School: Permission slip" }, "2026-12-19"),
    taskItem({ id: "trash", title: "Take out trash", recurrence: "daily" }, today),
    taskItem({ id: "later", title: "School: Book report" }, "2026-12-24"),
  ].filter((i): i is FamilyItem => i !== null);

  test("Today: today's events, all-day first, then by time", () => {
    expect(tvLists(items, today).today.map((i) => i.id)).toEqual(["all-day", "early-practice", "late-practice"]);
  });

  test("This week: the next six days by day, not today and not a week out", () => {
    const week = tvLists(items, today).week;
    expect(week.map((d) => d.day)).toEqual(["2026-12-22", "2026-12-26"]);
  });

  test("Tasks: due today or overdue, not later", () => {
    expect(tvLists(items, today).tasks.map((i) => i.id)).toEqual(["slip", "trash"]);
  });

  test("Coming up: the peek's groups", () => {
    const c = tvLists(items, today).comingUp;
    expect(c.overdue.map((i) => i.id)).toEqual(["slip"]);
    expect(c.thisWeek.map((i) => i.id)).toEqual(["trash", "later"]);
  });
});
