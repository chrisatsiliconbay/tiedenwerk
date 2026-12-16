import { expect, test, type Page } from "@playwright/test";
import { establishSession } from "./session";

const code = process.env.FAMILY_CODE;
test.skip(!code, "Needs a family session");
test.use({ serviceWorkers: "block", locale: "de-DE", viewport: { width: 320, height: 844 } });

// Verify the submitted preference without changing the stack's family.
async function captureChanges(page: Page) {
  const writes: { key: string; value: unknown }[] = [];
  await page.route("**/api/settings", route => {
    if (route.request().method() !== "PUT") return route.fallback();
    writes.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true } });
  });
  return writes;
}

test("weather unit arrow keys send the other unit system", async ({ page }) => {
  await establishSession(page, code!, "weather-choice");
  const writes = await captureChanges(page);
  await page.goto("/settings/weather");
  const selected = page.locator('[id^="units-"][aria-checked="true"]');
  await expect(selected).toBeVisible();
  const next = await selected.getAttribute("id") === "units-metric" ? "imperial" : "metric";
  const key = next === "imperial" ? "ArrowRight" : "ArrowLeft";
  await selected.focus();
  // Radix moves focus on the next task and activates the choice while the key is held.
  await page.keyboard.down(key);
  try {
    await expect(page.locator(`#units-${next}`)).toBeFocused();
  } finally {
    await page.keyboard.up(key);
  }
  await expect.poll(() => writes.find(change => change.key === "weather_units")?.value).toBe(next);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("photo source labels include their descriptions and select the intended source", async ({ page }) => {
  await establishSession(page, code!, "photo-choice");
  const writes = await captureChanges(page);
  await page.goto("/settings/photos");
  const sources = page.locator("#source");
  await expect(sources.getByRole("radio")).toHaveCount(5);
  const target = await page.locator("#source-upload").isChecked() ? "immich" : "upload";
  const label = sources.locator(`label[for="source-${target}"]`);
  expect((await label.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await label.locator("span").click();
  await expect.poll(() => writes.find(change => change.key === "photo_source")?.value).toEqual({ source: target });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
