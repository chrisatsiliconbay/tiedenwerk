import { expect, test } from "@playwright/test";
import {
  countByCategory,
  driverOf,
  eventItem,
  itemsIn,
  parseCategory,
  peekGroups,
  taskItem,
  whenLabel,
  withCategory,
} from "../src/lib/family-categories";

/**
 * Gravitt family fork (lib/family-categories.ts): categories read off the
 * title prefix, the "who drives" line, and the "coming up" peek's groups.
 * Pure, no stack.
 */

test.describe("category from the title", () => {
  test("reads the prefixes the intake skill writes", () => {
    expect(parseCategory("Sports: Connor – Clubhouse Academy field practice")).toEqual({
      category: "sports",
      rest: "Connor – Clubhouse Academy field practice",
    });
    expect(parseCategory("School: Permission slip due").category).toBe("school");
    expect(parseCategory("Meals: Tacos").category).toBe("meals");
    expect(parseCategory("Chores: Take out trash").category).toBe("chores");
    expect(parseCategory("Dr. appts: Dentist cleaning")).toEqual({ category: "dr", rest: "Dentist cleaning" });
    expect(parseCategory("Dr. appt: Ortho").category).toBe("dr");
    expect(parseCategory("Dr: Flu shot").category).toBe("dr");
  });

  test("accepts brackets, dashes and any case", () => {
    expect(parseCategory("[School] Early dismissal")).toEqual({ category: "school", rest: "Early dismissal" });
    expect(parseCategory("sports - Game vs Eagles").category).toBe("sports");
    expect(parseCategory("MEAL | Pizza night").category).toBe("meals");
  });

  test("needs a separator, so ordinary titles stay uncategorised", () => {
    expect(parseCategory("Dr. Smith checkup").category).toBeNull();
    expect(parseCategory("School play").category).toBeNull();
    expect(parseCategory("Sportsday at the park").category).toBeNull();
    expect(parseCategory("test")).toEqual({ category: null, rest: "test" });
  });

  test("writes the prefix back", () => {
    expect(withCategory("dr", " Dentist ")).toBe("Dr. appts: Dentist");
    expect(parseCategory(withCategory("dr", "Dentist")).category).toBe("dr");
  });
});

test.describe("who drives", () => {
  test("reads a Driver line from the description", () => {
    expect(driverOf("Field, High School session.\nDriver: Mom")).toBe("Mom");
    expect(driverOf("Who drives: Dad")).toBe("Dad");
    expect(driverOf("Facility. Driver - Chris. Uniform: Blue top")).toBe("Chris");
    expect(driverOf("Practice uniform: White Sponsor Top.")).toBeNull();
    expect(driverOf(null)).toBeNull();
  });
});

const ev = (id: string, title: string, day: string, extra: Record<string, unknown> = {}) =>
  eventItem({ id, title, ...extra }, day, null);
const task = (id: string, title: string, due: string | null, extra: Record<string, unknown> = {}) =>
  taskItem({ id, title, ...extra }, due);

test.describe("items", () => {
  test("an event names its person from the title when it has none", () => {
    const item = eventItem({ id: "e", title: "Sports: Connor – practice" }, "2026-12-21", null, (t) =>
      t.startsWith("Connor") ? "p-connor" : null,
    );
    expect(item.personId).toBe("p-connor");
    expect(item.deadline).toBe(false);
    const own = eventItem({ id: "e", title: "Sports: Connor – practice", person_id: "p-x" }, "2026-12-21", null, () => "p-connor");
    expect(own.personId).toBe("p-x");
  });

  test("a repeating task with no prefix is a chore; a done or undated task is no item", () => {
    expect(task("t", "Feed the cat", "2026-12-21", { recurrence: "daily" })?.category).toBe("chores");
    expect(task("t", "Feed the cat", "2026-12-21")?.category).toBeNull();
    expect(task("t", "School: Book report", null)).toBeNull();
    expect(task("t", "School: Book report", "2026-12-21", { completed: true })).toBeNull();
  });

  test("filters and counts by category", () => {
    const items = [
      ev("1", "Sports: Game", "2026-12-23"),
      ev("2", "Sports: Practice", "2026-12-22"),
      ev("3", "School: Concert", "2026-12-22"),
      ev("4", "Lunch with Bob", "2026-12-22"),
    ];
    expect(itemsIn(items, "sports").map((i) => i.id)).toEqual(["2", "1"]);
    expect(countByCategory(items)).toEqual({ meals: 0, school: 1, chores: 0, dr: 0, sports: 2 });
  });
});

test.describe("coming up peek", () => {
  const today = "2026-12-21";
  const items = [
    task("late", "School: Permission slip", "2026-12-18"),
    task("ancient", "School: Old form", "2026-10-01"),
    ev("past-event", "Sports: Registration deadline", "2026-12-19"),
    task("today", "Chores: Dishes", "2026-12-21", { recurrence: "daily" }),
    ev("due-event", "Sports: Tournament fee due", "2026-12-27"),
    ev("practice", "Sports: Practice", "2026-12-22"),
    task("next", "Dr. appts: Refill inhaler", "2026-12-28"),
    task("edge", "School: Project", "2027-01-03"),
    task("beyond", "School: Science fair", "2027-01-04"),
  ].filter((i) => i !== null);

  test("groups deadlines into Overdue, This week and Next week", () => {
    const groups = peekGroups(items, today);
    expect(groups.overdue.map((i) => i.id)).toEqual(["late"]);
    expect(groups.thisWeek.map((i) => i.id)).toEqual(["today", "due-event"]);
    expect(groups.nextWeek.map((i) => i.id)).toEqual(["next", "edge"]);
  });

  test("labels the days", () => {
    expect(whenLabel(today, "2026-12-18")).toBe("3 days late");
    expect(whenLabel(today, "2026-12-20")).toBe("1 day late");
    expect(whenLabel(today, today)).toBe("Today");
    expect(whenLabel(today, "2026-12-22")).toBe("Tomorrow");
    expect(whenLabel(today, "2026-12-26")).toBe("In 5 days");
  });
});
