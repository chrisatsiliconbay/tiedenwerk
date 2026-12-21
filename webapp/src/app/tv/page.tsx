"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { TvBoardView } from "@/components/family/tv-board-view";
import { useCountdowns } from "@/components/widgets/countdown-widget";
import { useFamilyItems } from "@/hooks/use-family-items";
import { useFamilyDisplayZone } from "@/hooks/use-family-time";
import { useClock } from "@/hooks/use-clock";
import { useCreatureBedtime, useMinuteClock } from "@/hooks/use-creature-mood";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { isSleepyTime } from "@/lib/creature-mood";
import { MINUTE_MS } from "@/lib/minute-clock";
import { scrollBehavior } from "@/lib/motion";
import { familySignName } from "@/lib/family-sign";
import { useFamilyStore } from "@/stores/family-store";
import {
  TV_IDLE_MS,
  TV_ROTATE_MS,
  TV_TILES,
  isBackKey,
  isOkKey,
  isTvTile,
  moveFocus,
  nextInRotation,
  tvLists,
  type Arrow,
  type TvTile,
} from "@/lib/tv-board";
const ARROWS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/**
 * Gravitt family fork (BUILD_PLAN Phase 4): the living-room TV board, a
 * 1920x1080 10-foot screen for the Fire TV app. Four tiles -- Today, This
 * week, Tasks and Coming up -- in a 2x2 grid under the clock and the
 * countdowns.
 *
 * The remote: arrows move the focus ring between tiles, OK opens a tile full
 * screen (up and down scroll it), Back closes it. Opening pushes `?open=`,
 * so the Fire TV app's Back (which goes back in the WebView's history)
 * closes it too.
 *
 * Idle for two minutes, the board rotates: each tile full screen for 20
 * seconds, then the board, round again. Rotation pushes `?idle=1` once, so
 * the first Back (or any key) stops it instead of leaving the board.
 * During the family's bedtime (Settings -> Creatures) the screen dims;
 * `?dim=off` keeps it bright.
 *
 * No navigation bar and no photo screensaver here (lib/constants.ts
 * NO_NAV_PATHS): the board is what the TV shows.
 */
export default function TvPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const openParam = params.get("open");
  const opened: TvTile | null = isTvTile(openParam) ? openParam : null;
  const idle = params.get("idle") === "1";
  const dimOff = params.get("dim") === "off";

  const { items, peopleById, todayKey, isLoading } = useFamilyItems({ back: 30, ahead: 14 });
  const lists = useMemo(() => tvLists(items, todayKey), [items, todayKey]);
  const { sorted: countdowns, daysLeft } = useCountdowns();
  const locale = useLocale();
  const familyName = familySignName(useFamilyStore((s) => s.family?.name), locale);

  const [focus, setFocus] = useState(0);
  const [rotating, setRotating] = useState<TvTile | null>(null);
  const lastInput = useRef(0);
  const scroller = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<Array<HTMLDivElement | null>>([]);

  useWakeLock(true);

  // What is full screen: a tile someone opened, else the rotation's.
  const shown: TvTile | null = opened ?? (idle ? rotating : null);

  const query = useCallback(
    (next: Record<string, string | null>) => {
      const q = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(next)) {
        if (v === null) q.delete(k);
        else q.set(k, v);
      }
      const s = q.toString();
      return s ? `${pathname}?${s}` : pathname;
    },
    [params, pathname],
  );

  // Someone is here: stop rotating, and pop the rotation's history entry.
  const wake = useCallback(() => {
    lastInput.current = Date.now();
    if (idle) {
      setRotating(null);
      router.back();
      return true;
    }
    return false;
  }, [idle, router]);

  useEffect(() => {
    lastInput.current = Date.now();
  }, []);

  // Back out of the rotation from outside (the Fire TV app's Back): idle=1 is
  // gone from the address, so count it as somebody.
  useEffect(() => {
    if (!idle) {
      lastInput.current = Date.now();
    }
  }, [idle]);

  // The idle rotation.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (opened || Date.now() - lastInput.current < TV_IDLE_MS) return;
      if (!idle) {
        setRotating(null);
        router.push(query({ idle: "1" }), { scroll: false });
        return;
      }
      setRotating((current) => nextInRotation(current));
    }, TV_ROTATE_MS);
    return () => window.clearInterval(id);
  }, [idle, opened, query, router]);

  // The remote.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (wake()) {
        event.preventDefault();
        return;
      }
      if (opened) {
        if (isBackKey(event.key)) {
          event.preventDefault();
          router.back();
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          scroller.current?.scrollBy({ top: event.key === "ArrowDown" ? 240 : -240, behavior: scrollBehavior() });
        }
        return;
      }
      if (ARROWS.has(event.key)) {
        event.preventDefault();
        setFocus((i) => moveFocus(i, event.key as Arrow));
      } else if (isOkKey(event.key)) {
        event.preventDefault();
        router.push(query({ open: TV_TILES[focus] }), { scroll: false });
      }
    };
    const onPointer = () => {
      wake();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [focus, opened, query, router, wake]);

  // Keep the browser's focus on the focused tile, so the ring is drawn.
  useEffect(() => {
    if (!shown) tileRefs.current[focus]?.focus({ preventScroll: true });
  }, [focus, shown]);

  // Dim during the family's bedtime.
  const zone = useFamilyDisplayZone();
  const bedtime = useCreatureBedtime();
  const minute = useMinuteClock();
  const dim = !dimOff && isSleepyTime(new Date(minute * MINUTE_MS), zone, bedtime);

  const clock = useClock(30_000, false);
  const chips = countdowns.filter((c) => daysLeft(c) <= 60).slice(0, 4);

  return (
    <TvBoardView
      familyName={familyName}
      lists={lists}
      people={peopleById}
      today={todayKey}
      now={clock.date}
      chips={chips.map((c) => ({ id: c.id, icon: c.icon, title: c.title, days: daysLeft(c) }))}
      focus={focus}
      shown={shown}
      opened={!!opened}
      dim={dim}
      isLoading={isLoading}
      tileRefs={tileRefs}
      scroller={scroller}
      onFocusTile={setFocus}
      onOpenTile={(tile, i) => {
        setFocus(i);
        router.push(query({ open: tile }), { scroll: false });
      }}
    />
  );
}
