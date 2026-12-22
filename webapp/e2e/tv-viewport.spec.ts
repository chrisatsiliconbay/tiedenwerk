import { test, expect } from "@playwright/test";
import { isTvUserAgent } from "../src/lib/tv-viewport";

// Gravitt family fork: only a Fire TV gets the 1920-wide page (app/layout.tsx).
const TVS = [
  "Mozilla/5.0 (Linux; Android 9; AFTR Build/PS7655; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 FamilyBoardTV/0.1.0",
  "Mozilla/5.0 (Linux; Android 9; AFTGAZL) AppleWebKit/537.36 (KHTML, like Gecko) Silk/120.1.1 like Chrome/120.0.0.0 Safari/537.36",
];
const OTHERS = [
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "",
  null,
];

test("a Fire TV is recognised, in our app and in its browser", () => {
  for (const ua of TVS) expect(isTvUserAgent(ua), ua).toBe(true);
});

test("phones, tablets and computers are not a TV", () => {
  for (const ua of OTHERS) expect(isTvUserAgent(ua), String(ua)).toBe(false);
});
