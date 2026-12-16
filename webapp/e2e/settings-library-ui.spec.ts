import { expect, test } from "@playwright/test";
import { GAMES } from "../src/plugins/games/catalog";
import { establishSession } from "./session";

const code = process.env.FAMILY_CODE;
test.skip(!code, "Needs a family session");
test.use({ serviceWorkers: "block", locale: "de-DE", viewport: { width: 320, height: 844 } });

test("the game library keeps all links and descriptions readable on a phone", async ({ page }) => {
  await establishSession(page, code!, "game-settings");
  await page.goto("/settings/games");
  const links = page.locator("#library a");
  await expect(links).toHaveCount(GAMES.length);
  for (const game of GAMES) {
    const link = page.locator(`#library a[href="${game.href}"]`);
    await expect(link).toBeVisible();
    expect(await link.evaluate(el => Array.from(el.querySelectorAll("span")).every(
      span => !span.textContent || span.scrollWidth <= span.clientWidth + 1,
    ))).toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("the reward shortcut reaches the catalogue and its fields fit a phone", async ({ page }) => {
  await establishSession(page, code!, "reward-settings");
  await page.route("**/rest/v1/point_rewards?*", route => route.fulfill({ json: [
    { id: "demo", title: "Filmabend", active: true, cost_points: 100, icon: "🎬" },
  ] }));
  await page.goto("/settings/creatures");
  const row = page.getByTestId("reward-row").first();
  await expect(row).toBeVisible();
  await page.locator('main a[href="#rewards"]').click();
  await expect(row).toBeInViewport();
  await expect(row.getByRole("spinbutton")).toHaveValue("100");
  await expect(row.getByRole("switch")).toBeChecked();
  const title = page.locator("#new-reward-title");
  const cost = page.locator("#new-reward-cost");
  const submit = page.locator('#rewards button[type="submit"]');
  await expect(submit).toBeDisabled();
  await title.fill("Picknick");
  await cost.fill("50");
  await expect(submit).toBeEnabled();
  expect(await title.evaluate(el => el.clientWidth)).toBeGreaterThan(150);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
