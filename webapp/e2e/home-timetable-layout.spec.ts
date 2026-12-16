import { expect, test } from "@playwright/test";
import { establishSession } from "./session";

const code = process.env.FAMILY_CODE;
test.skip(!code, "Needs a family with the standard dashboard");
test.use({ serviceWorkers: "block" });

test("the timetable title and child switcher fit narrow widget columns", async ({ page }) => {
  await establishSession(page, code!, "home-timetable-layout");
  const names = ["Riley", "Jordan", "Alexandria-Maximiliane"];
  await page.route("**/rest/v1/people?*", route => route.fulfill({
    json: names.map((name, i) => ({
      id: `00000000-0000-4000-8000-00000000000${i}`,
      name, is_child: true, color: "#7c3aed",
    })),
  }));
  await page.goto("/");
  const card = page.locator(".festival-grid .accent-border-top").filter({
    has: page.locator('a[href="/schedule"]'),
  });
  const children = card.locator("button[aria-pressed]");
  await expect(children).toHaveCount(names.length);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const title = card.getByRole("heading").first();
    await expect(title).toBeVisible();
    expect(await title.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    for (const control of [card.locator('a[href="/schedule"]'), ...await children.all()]) {
      // WebKit can report a scaled rectangle during the card entrance.
      await expect.poll(async () => {
        const bounds = await control.boundingBox();
        return bounds ? Math.min(bounds.width, bounds.height) : 0;
      }).toBeGreaterThanOrEqual(44);
    }
  }
  await children.last().click();
  await expect(children.last()).toHaveAttribute("aria-pressed", "true");
  await expect(children.first()).toHaveAttribute("aria-pressed", "false");
});
