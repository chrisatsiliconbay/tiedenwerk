import { NextResponse } from "next/server";
import sharp from "sharp";
import { publicStorageUrl } from "@/lib/db/public-url";
import { putObject } from "@/lib/files/store";
import { hitLimit } from "@/lib/rate-limit";
import { KEEP_IMAGE_USER_AGENT, KeepImageError, keepRemoteImage, storeScaledImage, type KeepImageDeps } from "@/lib/recipe-image-keep";
import { BlockedAddressError, safeFetch } from "@/lib/safe-fetch";
import { randomString } from "@/lib/secure-random";
import { validateExternalUrl } from "@/lib/validate-external-url";

const MAX_UPLOAD = 5 * 1024 * 1024;
export const MAX_IMAGE_INPUT = 4 * Math.ceil(MAX_UPLOAD / 3) + 23;
const inline = /^data:image\/(jpeg|png|webp);base64,/;
export const IMAGE_INPUT_HINT = "Use a public HTTPS image URL or a base64 JPEG, PNG or WebP data URL (up to 5 MiB inline).";

export function validRecipeImage(input: unknown): input is string {
  if (typeof input !== "string" || input.length > MAX_IMAGE_INPUT) return false;
  const prefix = input.match(inline);
  if (prefix) {
    const encoded = input.slice(prefix[0].length);
    return encoded.length > 0 && encoded.length % 4 === 0 &&
      /^[A-Za-z0-9+/]+={0,2}$/.test(encoded) && Buffer.byteLength(encoded, "base64") <= MAX_UPLOAD;
  }
  if (input.length > 4096 || !/^https:\/\//i.test(input) || /[\s\\]/.test(input)) return false;
  const parsed = validateExternalUrl(input);
  return parsed.ok && !parsed.url.username && !parsed.url.password;
}

const storage = {
  stamp: () => `${Date.now()}-${randomString(16)}`,
  store: (key: string, data: Uint8Array) => putObject("recipe-images", key, data),
  urlFor: (key: string) => publicStorageUrl("recipe-images", key),
};

export class ImageRateLimitError extends Error {}

/** Import as a family upload. Never put inline bytes or a possibly signed download link in a recipe or a backup. */
export async function saveRecipeImage(familyId: string, input: string): Promise<string> {
  if (!validRecipeImage(input)) throw new KeepImageError("not_an_image");
  if (hitLimit(`keep-image:${familyId}`, 120, 60_000).limited) throw new ImageRateLimitError();
  const prefix = input.match(inline);
  const deps: KeepImageDeps = {
    ...storage,
    fetchRemote: (url, signal) => safeFetch(url, {
      signal, headers: { "User-Agent": KEEP_IMAGE_USER_AGENT, Accept: "image/jpeg, image/png, image/webp" },
    }),
    isBlocked: (err) => err instanceof BlockedAddressError,
    scale: async (bytes, edge) => {
      const image = sharp(bytes, { limitInputPixels: 80_000_000 });
      const { format } = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(format) || (prefix && prefix[1] !== format)) {
        throw new Error("Unsupported recipe picture");
      }
      return image.rotate().resize(edge, edge, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    },
  };
  if (!prefix) return keepRemoteImage(input, familyId, deps);
  return storeScaledImage(Buffer.from(input.slice(prefix[0].length), "base64"), familyId, deps);
}

export function recipeImageError(err: unknown): NextResponse | undefined {
  if (err instanceof ImageRateLimitError) {
    return NextResponse.json({ error: "Too many image imports", code: "rate_limited" }, { status: 429 });
  }
  if (!(err instanceof KeepImageError)) return;
  if (err.reason === "storage") {
    return NextResponse.json({ error: "Recipe image storage unavailable", code: "internal_error" }, { status: 503 });
  }
  return NextResponse.json({ error: "Cannot import image_url. " + IMAGE_INPUT_HINT, code: "invalid_request" }, { status: 400 });
}
