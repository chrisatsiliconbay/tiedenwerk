import { expect, test } from "@playwright/test";
import { homeGridLifts } from "../src/hooks/use-home-grid";

const left = (height: number) => ({ start: 0, end: 100, height });
const right = (height: number) => ({ start: 124, end: 224, height });
const wide = (height: number) => ({ start: 0, end: 224, height });

test("the next card uses space under a shorter neighbour, then a wide card clears both columns", () => {
  expect(homeGridLifts([left(80), right(200), left(240), right(40), wide(120)], 24))
    .toEqual([0, 0, 120, 0, 0]);
});

test("a later card never overtakes an earlier one, even across row breaks", () => {
  expect(homeGridLifts([left(300), right(80), left(90), right(50)], 24)).toEqual([0, 0, 0, 0]);
  expect(homeGridLifts([left(80), right(300), left(60), right(80), left(90)], 24))
    .toEqual([0, 0, 220, 0, 80]);
});

test("keep single columns and small height differences aligned", () => {
  expect(homeGridLifts([left(99), left(140), left(82)], 16)).toEqual([0, 0, 0]);
  expect(homeGridLifts([left(90), right(100), left(80), right(90)], 24)).toEqual([0, 0, 0, 0]);
});

test("align a short timetable with birthdays when the full-width week cannot move up", () => {
  expect(homeGridLifts([left(263), right(354), left(199), right(387), wide(208)], 24))
    .toEqual([0, 0, 0, 0, 0]);
});
