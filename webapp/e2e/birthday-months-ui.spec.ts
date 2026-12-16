import { expect, test } from "@playwright/test";
import { establishSession } from "./session";

const code = process.env.FAMILY_CODE;
test.skip(!code, "Needs a family with birthdays");
test.use({ serviceWorkers: "block" });

test("each month expands with every matching birthday, including entries in different sections", async ({ page }) => {
  await establishSession(page, code!, "Birthday months");
  await page.goto("/birthdays", { waitUntil: "domcontentloaded" });
  const buttons = page.getByTestId("birthday-months").getByRole("button");
  await expect(buttons).toHaveCount(12, { timeout: 30_000 });
  const list = page.locator("#birthday-month-list");
  for (let month = 0; month < 12; month++) {
    const button = buttons.nth(month);
    const expected = await page.locator(`[data-section] [data-month="${month}"]`).evaluateAll(
      (rows) => rows.map((row) => row.getAttribute("data-birthday-row")).sort(),
    );
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(list).toBeVisible();
    await expect(list.locator("h3 .household-count")).toHaveText(String(expected.length));
    await expect(button).toHaveAccessibleName(new RegExp(` · ${expected.length}$`));
    const actual = await list.locator("[data-birthday-row]").evaluateAll(
      (rows) => rows.map((row) => row.getAttribute("data-birthday-row")).sort(),
    );
    expect(actual).toEqual(expected);
  }
  await buttons.last().click();
  await expect(list).toBeHidden();
  await expect(page.getByTestId("birthday-months").locator('[aria-current="date"]')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
