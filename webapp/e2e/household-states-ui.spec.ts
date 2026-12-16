import { expect, test } from "@playwright/test";
import { establishSession } from "./session";
import de from "../messages/de.json";

const familyCode = process.env.FAMILY_CODE;
test.skip(!familyCode, "Set FAMILY_CODE for the local stack");
test.use({ locale: "de-DE", viewport: { width: 320, height: 740 }, serviceWorkers: "block" });

for (const [path, table, title] of [
  ["notes", "notes", de.notes.emptyTitle],
  ["recipes", "recipes", de.recipes.emptyTitle],
  ["birthdays", "birthdays", de.birthdays.emptyTitle],
  ["shopping", "shopping_items", de.shopping.emptyTitle],
  ["todos", "todos", de.todos.emptyNewTitle],
]) {
  test(`${path} announces loading before showing an empty list on phones`, async ({ page }) => {
    await establishSession(page, familyCode!, "household-states");
    // Birthdays also come from family members, independently of manual entries.
    if (path === "birthdays") {
      await page.route("**/rest/v1/people?*", (route) => route.fulfill({ json: [] }));
    }
    let release!: () => void;
    const pending = new Promise<void>((resolve) => { release = resolve; });
    await page.route(`**/rest/v1/${table}?*`, async (route) => {
      await pending;
      await route.fulfill({ json: [] });
    });
    const main = page.locator("main");
    const status = main.getByRole("status").filter({ hasText: de.common.loading });
    const empty = main.getByText(title, { exact: true });
    const width = () => page.evaluate(() => document.documentElement.scrollWidth);
    try {
      await page.goto(`/${path}`, { waitUntil: "domcontentloaded" });
      await expect(status).toHaveCount(1);
      await expect(main.locator(".skeleton-shimmer").first()).toBeVisible();
      await expect(empty).toHaveCount(0);
      expect(await width()).toBe(320);
    } finally {
      release();
    }
    await expect(empty).toBeVisible();
    await expect(status).toHaveCount(0);
    await expect(main.locator(".skeleton-shimmer")).toHaveCount(0);
    expect(await width()).toBe(320);

    const actions: Record<string, string> = {
      notes: de.notes.newButton,
      todos: de.todos.newButton,
      birthdays: de.birthdays.emptyAction,
      recipes: de.recipes.importButton,
    };
    const action = actions[path];
    if (!action) return;
    const primary = main.getByRole("button", { name: action, exact: true });
    for (const viewportWidth of [320, 1440]) {
      await page.setViewportSize({ width: viewportWidth, height: 900 });
      await expect(primary).toHaveCount(1);
      await expect(primary).toBeInViewport();
      if (path === "birthdays") {
        await expect(main.getByRole("button", { name: de.birthdays.newButton, exact: true })).toHaveCount(0);
        await expect(main.getByRole("button", { name: de.birthdays.import.button })).toBeVisible();
      }
      if (path === "recipes") {
        await expect(main.locator('a[href="/recipes/new"]')).toBeVisible();
        await expect(main.locator('a[href="/recipes/search"]')).toBeVisible();
      }
    }
    await primary.click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });
}
