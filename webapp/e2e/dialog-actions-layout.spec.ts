import { expect, test } from "@playwright/test";
import postcss from "postcss";
import tailwind from "tailwindcss";
import { dialogPadding, dialogHeader, dialogFooter, dialogTitle } from "../src/components/ui/dialog-styles";
import { buttonVariants } from "../src/components/ui/button";

// CI installs browsers in the stack jobs only. Local runs need no server.
test.skip(!!process.env.CI && !process.env.PLAYWRIGHT_BASE_URL, "Runs in browser CI");

test("form and confirmation actions wrap inside the panel at large text sizes", async ({ page }) => {
  const markup = ["pr-10", ""].map(inset => `
    <section class="grid gap-4 ${dialogPadding} mx-4 max-w-lg [&>*]:min-w-0">
      <div class="${dialogHeader} ${inset}">
        <h2 class="${dialogTitle}">Änderungen für alle übernehmen?</h2>
      </div>
      <div class="${dialogFooter}">
        <button class="${buttonVariants({ variant: "outline" })}">Abbrechen</button>
        <button class="${buttonVariants()}">Alle ausgewählten Einträge endgültig entfernen</button>
      </div>
    </section>
  `).join("");
  const { css } = await postcss([tailwind({ content: [{ raw: markup, extension: "html" }] })])
    .process("@tailwind base; @tailwind utilities;", { from: undefined });
  await page.setContent(`<style>${css}html{font-size:20px}</style>${markup}`);
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const panel of await page.locator("section").all()) {
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      expect(await panel.locator("div").first().evaluate(el => getComputedStyle(el).textAlign)).toBe("left");
      for (const button of await panel.getByRole("button").all()) {
        expect(await button.evaluate(el =>
          el.clientHeight >= 44 && el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth
        )).toBe(true);
      }
    }
  }
});
