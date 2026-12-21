"use client";

import type { ReactNode, RefObject } from "react";
import { format } from "date-fns";
import { AlarmClock, CalendarDays, CheckSquare, Sun } from "lucide-react";
import { FamilyItemRow, ItemsSkeleton } from "@/components/family/family-items";
import { PEEK_GROUPS, type FamilyItem } from "@/lib/family-categories";
import { TV_TILES, TV_TILE_TITLES, type TvLists, type TvTile } from "@/lib/tv-board";
import { cn } from "@/lib/utils";
import type { Person } from "@/types/database";

const ICONS: Record<TvTile, typeof Sun> = { today: Sun, week: CalendarDays, tasks: CheckSquare, comingUp: AlarmClock };

export interface TvChip {
  id: string;
  icon: string;
  title: string;
  days: number;
}

/**
 * Gravitt family fork: what the TV board (app/tv) draws, from data the page
 * hands it. The page owns the remote, the idle rotation and the dimming.
 */
export function TvBoardView({
  lists,
  people,
  today,
  now,
  chips,
  focus,
  shown,
  opened,
  dim,
  isLoading,
  tileRefs,
  scroller,
  onFocusTile,
  onOpenTile,
}: {
  lists: TvLists;
  people: Map<string, Person>;
  today: string;
  /** The family's wall time, for the clock. */
  now: Date;
  chips: TvChip[];
  focus: number;
  /** The tile shown full screen, if any. */
  shown: TvTile | null;
  /** Whether someone opened it (else the idle rotation shows it). */
  opened: boolean;
  dim: boolean;
  isLoading: boolean;
  tileRefs: RefObject<Array<HTMLDivElement | null>>;
  scroller: RefObject<HTMLDivElement | null>;
  onFocusTile: (index: number) => void;
  onOpenTile: (tile: TvTile, index: number) => void;
}) {
  return (
    <main
      id="main-content"
      data-testid="tv-board"
      className="relative flex h-dvh flex-col overflow-hidden bg-background px-12 pb-10 pt-8 text-foreground transition-[filter] duration-1000"
      style={dim ? { filter: "brightness(0.35)" } : undefined}
    >
      <div className="page-gradient" />
      <header className="relative z-10 mb-8 flex items-end justify-between gap-8">
        <div>
          <p className="font-display text-8xl font-light leading-none tabular-nums">{format(now, "h:mm")}
            <span className="ml-3 text-4xl text-muted-foreground">{format(now, "a")}</span>
          </p>
          <p className="mt-2 text-3xl text-muted-foreground">{format(now, "EEEE, MMMM d")}</p>
        </div>
        {chips.length > 0 && (
          <ul className="flex flex-wrap justify-end gap-3" aria-label="Countdowns">
            {chips.map((c) => {
              const days = c.days;
              return (
                <li key={c.id} className="flex items-center gap-3 rounded-full border border-border/70 bg-card px-5 py-2 text-2xl">
                  <span aria-hidden="true">{c.icon}</span>
                  <span className="font-display font-medium tabular-nums">{days === 0 ? "Today" : days === 1 ? "1 day" : `${days} days`}</span>
                  <span className="text-muted-foreground">{days === 0 ? c.title : `to ${c.title}`}</span>
                </li>
              );
            })}
          </ul>
        )}
      </header>

      <div className="relative z-10 grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-6">
        {TV_TILES.map((tile, i) => {
          const Icon = ICONS[tile];
          return (
            <div
              key={tile}
              role="button"
              tabIndex={0}
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              data-testid={`tv-tile-${tile}`}
              onClick={() => onOpenTile(tile, i)}
              onKeyDown={(e) => {
                // The page's own key handler opens tiles; stop the browser's
                // default for Space/Enter on a role=button.
                if (e.key === " ") e.preventDefault();
              }}
              onFocus={() => onFocusTile(i)}
              className={cn(
                "flex min-h-0 flex-col overflow-hidden rounded-3xl border-2 bg-card/80 p-6 text-left outline-none transition-[border-color,transform] duration-200",
                focus === i ? "scale-[1.01] border-foreground ring-4 ring-foreground/30" : "border-border/60",
              )}
            >
              <h2 className="mb-4 flex items-center gap-3 font-display text-4xl font-medium">
                <Icon className="size-9" strokeWidth={1.5} aria-hidden="true" />
                {TV_TILE_TITLES[tile]}
                <span className="ml-auto rounded-full bg-muted px-3 text-2xl tabular-nums text-muted-foreground">{countOf(lists, tile)}</span>
              </h2>
              <div className="min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_bottom,black_80%,transparent)]">
                {isLoading ? <ItemsSkeleton rows={3} large /> : <TileBody tile={tile} lists={lists} people={people} today={today} />}
              </div>
            </div>
          );
        })}
      </div>

      {shown && (
        <div className="absolute inset-0 z-20 flex flex-col bg-background px-16 py-10" role="dialog" aria-label={TV_TILE_TITLES[shown]}>
          <div className="page-gradient" />
          <h2 className="relative z-10 mb-6 flex items-center gap-4 font-display text-6xl font-light">
            {(() => {
              const Icon = ICONS[shown];
              return <Icon className="size-14" strokeWidth={1.25} aria-hidden="true" />;
            })()}
            {TV_TILE_TITLES[shown]}
            <span className="ml-auto text-2xl text-muted-foreground">{opened ? "Back to close" : "Press any button"}</span>
          </h2>
          <div ref={scroller} className="relative z-10 min-h-0 flex-1 overflow-y-auto pr-4">
            <TileBody tile={shown} lists={lists} people={people} today={today} full />
          </div>
        </div>
      )}
    </main>
  );
}

function countOf(lists: TvLists, tile: TvTile): number {
  switch (tile) {
    case "today":
      return lists.today.length;
    case "week":
      return lists.week.reduce((n, d) => n + d.items.length, 0);
    case "tasks":
      return lists.tasks.length;
    case "comingUp":
      return lists.comingUp.overdue.length + lists.comingUp.thisWeek.length + lists.comingUp.nextWeek.length;
  }
}

function TileBody({
  tile,
  lists,
  people,
  today,
  full = false,
}: {
  tile: TvTile;
  lists: TvLists;
  people: Map<string, Person>;
  today: string;
  full?: boolean;
}) {
  const rows = (items: FamilyItem[], showDay = false) => (
    <ul className="space-y-3">
      {items.map((item) => (
        <FamilyItemRow
          key={item.key}
          item={item}
          person={item.personId ? people.get(item.personId) : undefined}
          today={today}
          showDay={showDay}
          large
        />
      ))}
    </ul>
  );
  const empty = (text: string) => <p className="text-2xl text-muted-foreground">{text}</p>;

  switch (tile) {
    case "today":
      return lists.today.length ? rows(lists.today) : empty("Nothing on the calendar today.");
    case "tasks":
      return lists.tasks.length ? rows(lists.tasks, true) : empty("All done for today.");
    case "week":
      return lists.week.length ? (
        <div className="space-y-5">
          {lists.week.map(({ day, items }) => (
            <Section key={day} title={format(new Date(`${day}T00:00:00`), "EEEE, MMM d")}>
              {rows(items)}
            </Section>
          ))}
        </div>
      ) : (
        empty("Nothing on the calendar this week.")
      );
    case "comingUp": {
      const groups = PEEK_GROUPS.filter((g) => lists.comingUp[g.key].length > 0);
      if (!groups.length) return empty("Nothing due in the next two weeks.");
      return (
        <div className={cn(full ? "grid grid-cols-3 gap-8" : "space-y-5")}>
          {groups.map((g) => (
            <Section key={g.key} title={g.label} danger={g.key === "overdue"}>
              {rows(lists.comingUp[g.key], true)}
            </Section>
          ))}
        </div>
      );
    }
  }
}

function Section({ title, danger, children }: { title: string; danger?: boolean; children: ReactNode }) {
  return (
    <section>
      <h3 className={cn("mb-2 text-2xl font-medium text-muted-foreground", danger && "text-destructive")}>{title}</h3>
      {children}
    </section>
  );
}
