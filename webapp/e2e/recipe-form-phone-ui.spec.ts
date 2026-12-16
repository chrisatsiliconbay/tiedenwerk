import { expect, test } from "@playwright/test";
import { establishSession } from "./session";
import de from "../messages/de.json";

const familyCode = process.env.FAMILY_CODE;
test.skip(!familyCode, "Set FAMILY_CODE for the local stack");
test.use({ locale: "de-DE", viewport: { width: 320, height: 740 }, serviceWorkers: "block" });

test("long ingredients and recipe actions fit a narrow phone", async ({ page }) => {
  await establishSession(page, familyCode!, "recipe-form-phone");
  await page.goto("/recipes/new", { waitUntil: "domcontentloaded" });
  const form = page.locator("form").filter({ has: page.locator("#title") });
  await form.locator("#title").fill("Frühstücksbrot");
  const lines = form.getByTestId("ingredient-line");
  const ingredient = "Vollkorndinkelbrotbackmischung";
  await lines.first().fill(`200 g ${ingredient}`);
  const preview = form.getByTestId("ingredient-preview").first();
  await expect(preview).toContainText(ingredient);
  expect(await preview.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const steps = form.locator("ol textarea");
  for (const [label, rows] of [[de.recipes.form.addIngredient, lines], [de.recipes.form.addStep, steps]] as const) {
    const count = await rows.count();
    const add = form.getByRole("button", { name: label, exact: true });
    expect(await add.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
    await add.click();
    await expect(rows).toHaveCount(count + 1);
  }
  await expect(lines.first()).toHaveValue(`200 g ${ingredient}`);
  const save = form.locator('button[type="submit"]');
  await expect(save).toBeEnabled();
  await save.scrollIntoViewIfNeeded();
  await save.click({ trial: true });
  await expect(form.getByRole("link", { name: de.common.cancel })).toBeInViewport();
  expect(await form.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});
