import { test, expect } from "@playwright/test";
import { familySignName } from "../src/lib/family-sign";

/** Gravitt family fork: how the family's name reads on Home. No stack. */
test("a bare surname reads as a family; anything else is shown as typed", () => {
  expect(familySignName("Gravitt", "en")).toBe("The Gravitt Family");
  expect(familySignName("  Gravitt ", "en-US")).toBe("The Gravitt Family");
  expect(familySignName("Gravitt Family", "en")).toBe("Gravitt Family");
  expect(familySignName("The  Gravitts", "en")).toBe("The Gravitts");
  expect(familySignName("Family", "en")).toBe("Family");
  expect(familySignName("Müller", "de")).toBe("Müller");
});

test("no name, no sign", () => {
  for (const none of [undefined, null, "", "  "]) expect(familySignName(none, "en")).toBe("");
});
