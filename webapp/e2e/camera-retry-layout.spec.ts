import { expect, test } from "@playwright/test";
import { establishSession } from "./session";

const code = process.env.FAMILY_CODE;
test.skip(!code, "Needs a family session");
test.use({ serviceWorkers: "block", locale: "de-DE", viewport: { width: 320, height: 760 } });

test("failed cameras keep their names and all retry buttons visible on a narrow phone", async ({ page }) => {
  await establishSession(page, code!, "Camera layout");
  const cameras = ["Küche", "Haustür"].map((name, position) => ({
    id: "layout-" + position, name, position, enabled: true, stream_type: "mjpeg",
    stream_url: "https://example.invalid/stream",
  }));
  await page.route(/\/api\/settings\?.*key=cameras(&|$)/, route =>
    route.fulfill({ json: { key: "cameras", value: { cameras } } }));
  let attempts = 0;
  await page.route("**/api/cameras?*", route => {
    attempts++;
    return route.fulfill({ status: 503 });
  });
  await page.goto("/cameras", { waitUntil: "domcontentloaded" });
  const errors = page.locator("main .camera-failure");
  await expect(errors).toHaveCount(2);
  for (const { name } of cameras) {
    const title = page.getByText(name, { exact: true }).first();
    await expect(title).toBeVisible();
    expect(await title.evaluate(el => el.clientHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1)).toBe(true);
  }
  const retryAll = page.getByRole("button", { name: /Fehlgeschlagene Streams/ });
  await expect(retryAll).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const before = attempts;
  await retryAll.click();
  await expect.poll(() => attempts).toBeGreaterThanOrEqual(before + 2);
  await expect(errors).toHaveCount(2);
});
