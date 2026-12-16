import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const css = readFileSync("src/app/globals.css", "utf8");

// CI installs browsers in the stack jobs only. Local runs need no server.
test.skip(!!process.env.CI && !process.env.PLAYWRIGHT_BASE_URL, "Runs in browser CI");

test("delayed idle panels stay hidden until their entrance and photos retain full coverage", async ({ page }) => {
  await page.setContent(`<html data-motion="full"><style>${css}</style><body>
    <div class="screensaver-photo screensaver-photo-out"></div>
    <div class="screensaver-photo screensaver-photo-in"></div>
    <div class="screensaver-slide-down" style="animation-delay: 800ms"></div>
    <div class="screensaver-fade-in" style="animation-delay: 2s"></div>
  </body></html>`);
  const frame = (ms: number) => page.evaluate(time => {
    return Array.from(document.querySelectorAll("div"), node => {
      const [animation] = node.getAnimations();
      animation.pause();
      animation.currentTime = time;
      return Number(getComputedStyle(node).opacity);
    });
  }, ms);
  expect(await frame(0)).toEqual([1, 0, 0, 0]);
  expect(await frame(500)).toEqual([1, expect.any(Number), 0, 0]);
  const [outgoing, incoming] = await frame(1700);
  expect(outgoing).toBe(1);
  expect(incoming).toBeGreaterThan(0);
  expect(incoming).toBeLessThan(1);
  expect(await frame(3100)).toEqual([0, 1, 1, 1]);

  for (const motion of ["reduced", "off"]) {
    await page.evaluate(mode => { document.documentElement.dataset.motion = mode; }, motion);
    const states = await page.locator("div").evaluateAll(nodes =>
      nodes.map(node => [getComputedStyle(node).animationName, getComputedStyle(node).opacity]));
    expect(states).toEqual([["none", "0"], ["none", "1"], ["none", "1"], ["none", "1"]]);
  }
});
