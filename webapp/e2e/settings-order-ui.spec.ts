import { expect, test } from "@playwright/test";
import { establishSession } from "./session";

const code = process.env.FAMILY_CODE;
test.skip(!code, "Needs a family session");
test.use({ serviceWorkers: "block", locale: "de-DE", viewport: { width: 320, height: 844 } });

for (const pageName of ["widgets", "navigation"]) {
  test(`${pageName}: keyboard ordering keeps focus and survives a reload`, async ({ page }) => {
    await establishSession(page, code!, "settings-order-" + pageName);
    await page.goto("/settings/" + pageName);
    const handles = page.locator('main button[aria-keyshortcuts="ArrowUp ArrowDown"]');
    await expect(handles.nth(1)).toBeVisible();
    const label = await handles.first().getAttribute("aria-label");
    expect(label).toBeTruthy();
    await handles.first().press("ArrowUp");
    await expect(handles.first()).toHaveAttribute("aria-label", label!);
    await page.keyboard.press("ArrowDown");
    await expect(handles.nth(1)).toHaveAttribute("aria-label", label!);
    await expect(handles.nth(1)).toBeFocused();
    await page.reload();
    await expect(handles.nth(1)).toHaveAttribute("aria-label", label!);
    await handles.nth(1).press("ArrowUp");
    await expect(handles.first()).toHaveAttribute("aria-label", label!);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

test("screensaver preview and layout management are reachable together on a phone", async ({ page }) => {
  await establishSession(page, code!, "settings-preview");
  await page.goto("/settings/screensaver");
  const section = page.locator("#preview");
  await expect(section.locator("#screensaver-preview")).toBeInViewport();
  const layouts = section.getByRole("link");
  await expect(layouts).toBeInViewport();
  await layouts.click();
  await expect(page).toHaveURL(/\/settings\/layouts$/);
});
