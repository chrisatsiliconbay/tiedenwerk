import { expect, test } from "@playwright/test";
import { isEventFor } from "../src/lib/family-event-person";

/**
 * Gravitt family fork (lib/family-event-person.ts): a member's card on Home
 * counts an event that names them in its title, not only one assigned to
 * them. Pure, no stack.
 */

const people = [
  { id: "dad", name: "Chris Gravitt" },
  { id: "mom", name: "Mom Gravitt" },
  { id: "connor", name: "Connor" },
  { id: "kid", name: "Kate" },
];

test("an unassigned synced event counts for the person its title names", () => {
  const practice = { title: "Sports: Connor – Clubhouse Academy field practice", person_id: null, calendar: { person_id: null } };
  expect(isEventFor(practice, "connor", people)).toBe(true);
  expect(isEventFor(practice, "kid", people)).toBe(false);
});

test("an assigned event still counts for its person, and also for the one its title names", () => {
  const onDadsCalendar = { title: "Sports: Connor – lift only", person_id: null, calendar: { person_id: "dad" } };
  expect(isEventFor(onDadsCalendar, "dad", people)).toBe(true);
  expect(isEventFor(onDadsCalendar, "connor", people)).toBe(true);
  expect(isEventFor({ title: "Dentist", person_id: "kid" }, "kid", people)).toBe(true);
});

test("a shared surname or a name inside another word names nobody", () => {
  expect(isEventFor({ title: "Gravitt family dinner" }, "dad", people)).toBe(false);
  expect(isEventFor({ title: "O'Connorsville trip" }, "connor", people)).toBe(false);
  expect(isEventFor({ title: null }, "connor", people)).toBe(false);
});
