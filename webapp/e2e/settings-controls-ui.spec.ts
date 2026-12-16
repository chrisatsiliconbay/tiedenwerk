import { expect, test } from "@playwright/test";
import { establishSession } from "./session";

const code = process.env.FAMILY_CODE;
test.skip(!code, "Needs a family session");
test.use({ serviceWorkers: "block", locale: "de-DE", viewport: { width: 320, height: 844 } });

test("the monthly theme has one named, pressed choice on a narrow phone", async ({ page }) => {
  await establishSession(page, code!, "settings-month-choice");
  await page.goto("/settings/theme");
  const months = page.locator("#monthly-theme button[aria-pressed]");
  await expect(months).toHaveCount(12);
  await expect(page.locator('#monthly-theme button[aria-pressed="true"]')).toHaveCount(1);
  for (const month of await months.all()) {
    await expect(month).toHaveAccessibleName(/.+/);
    const box = await month.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a long integration permission wraps and its label toggles just that choice", async ({ page }) => {
  await establishSession(page, code!, "settings-permission-choice");
  const scope = "family:very-long-permission-name-to-test-wrapping";
  await page.route("**/api/integration-tokens", route =>
    route.fulfill({ json: { tokens: [], scopes: ["family:read", scope] } }));
  await page.goto("/settings/integrations");
  const form = page.locator("#create-token");
  const label = form.locator("label").filter({ hasText: scope });
  const permission = form.getByRole("checkbox", { name: scope });
  await expect(permission).not.toBeChecked();
  await label.click();
  await expect(permission).toBeChecked();
  await expect(form.getByRole("checkbox", { name: "family:read" })).toBeChecked();
  expect((await label.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
