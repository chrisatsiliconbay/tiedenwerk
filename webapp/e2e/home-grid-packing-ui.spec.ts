import { expect, test } from "@playwright/test";
import { establishSession } from "./session";

const code = process.env.FAMILY_CODE;
test.skip(!code, "Needs a family on the built-in dashboard");

test("Home repacks on resize, late content and widget removal without covering the next row", async ({ page }) => {
  await establishSession(page, code!, "home-grid-packing");
  await page.setViewportSize({ width: 1080, height: 1920 });
  await page.goto("/");
  const grid = page.locator("main .festival-grid");
  await expect(grid).toBeVisible();

  // Fixed content heights make the expected gaps independent of the family's data.
  await page.addStyleTag({ content: ".festival-grid > :not([data-probe]) { display:none !important }" });
  await grid.evaluate(el => {
    for (const height of [80, 200, 240, 40, 120]) {
      const probe = document.createElement("div");
      probe.dataset.probe = "";
      probe.style.height = height + "px";
      if (height === 120) probe.style.gridColumn = "1 / -1";
      el.appendChild(probe);
    }
  });
  const probes = grid.locator("[data-probe]");
  const positions = () => probes.evaluateAll(nodes => nodes.map(node => (node as HTMLElement).offsetTop));
  await expect.poll(positions).toEqual([0, 0, 104, 224, 368]);
  await probes.first().evaluate(el => { el.style.height = "300px"; });
  await expect.poll(positions).toEqual([0, 0, 324, 324, 588]);
  await probes.first().evaluate(el => el.remove());
  await expect.poll(positions).toEqual([0, 0, 224, 288]);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(positions).toEqual([0, 216, 472, 528]);
});
