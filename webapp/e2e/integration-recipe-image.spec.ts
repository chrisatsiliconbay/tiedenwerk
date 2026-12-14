import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { recipeImageError, saveRecipeImage, validRecipeImage } from "../src/lib/integration-recipe-image";
import { KeepImageError } from "../src/lib/recipe-image-keep";

const family = "11111111-1111-4111-8111-111111111111";

test("recipe images accept public HTTPS and bounded inline pictures only", () => {
  expect(validRecipeImage("https://images.example.org/meal.jpg")).toBe(true);
  for (const bad of [false, null, "", "http://example.org/a.jpg", "https://127.0.0.1/p",
    "https://user:pass@example.org/p", "https://[::1]/p", "/storage/v1/object/public/recipe-images/other/a",
    "javascript:alert(1)", "data:image/svg+xml;base64,AAAA", "data:image/png;base64,!!!=",
    "data:image/png;base64," + Buffer.alloc(5 * 1024 * 1024 + 1).toString("base64")]) {
    expect(validRecipeImage(bad)).toBe(false);
  }
});

test("decode actual uploads into local WebP files, ignoring metadata and refusing invalid bytes", async ({}, info) => {
  const root = info.outputPath("files");
  const old = process.env.FILES_DIR;
  process.env.FILES_DIR = root;
  try {
    for (const format of ["png", "jpeg", "webp"] as const) {
      const bytes = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: "#2b6" } })
        .withMetadata().toFormat(format).toBuffer();
      const url = await saveRecipeImage(family, `data:image/${format};base64,${bytes.toString("base64")}`);
      expect(url).toMatch(new RegExp("^/storage/v1/object/public/recipe-images/" + family + "/[a-zA-Z0-9-]+\\.webp$"));
      const file = await readFile(root + url.slice("/storage/v1/object/public".length));
      const meta = await sharp(file).metadata();
      expect(meta).toMatchObject({ format: "webp", width: 1600, height: 800 });
      expect(meta.exif).toBeUndefined();
    }
    await expect(saveRecipeImage(family, "data:image/png;base64,AAAA")).rejects.toMatchObject({ reason: "undecodable" });
    expect(recipeImageError(new KeepImageError("undecodable"))?.status).toBe(400);
    expect(recipeImageError(new KeepImageError("storage"))?.status).toBe(503);
  } finally {
    if (old === undefined) delete process.env.FILES_DIR;
    else process.env.FILES_DIR = old;
  }
});
