/**
 * Gravitt family fork: how wide a page is drawn on the living-room TV.
 *
 * Fire OS reports a 1080p screen as 960x540 at density 2 (a 4K one the same,
 * at density 4), so `width=device-width` draws every page at half its design
 * size: twice as big, with no room for what is in it. On a TV the page asks
 * for the 1920 pixels it is designed for instead.
 */
export const TV_VIEWPORT_WIDTH = 1920;

/**
 * Our own Fire TV app (firetv/ adds "FamilyBoardTV/x.y.z"), or any browser on
 * a Fire TV, whose model names all start with "AFT" (AFTR, AFTGAZL, ...).
 */
export function isTvUserAgent(userAgent: string | null | undefined): boolean {
  return /\bFamilyBoardTV\/|\bAFT[A-Z0-9]+\b/.test(userAgent ?? "");
}
