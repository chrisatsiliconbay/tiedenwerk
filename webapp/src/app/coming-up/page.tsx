"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { AlarmClock, CheckCircle2, LayoutList, Mail } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ErrorState } from "@/components/error-state";
import { LoadingStatus } from "@/components/loading-status";
import { TYPE } from "@/components/type-scale";
import { Button } from "@/components/ui/button";
import { CategoryChip, FamilyItemRow, ItemsSkeleton } from "@/components/family/family-items";
import { useCountdowns } from "@/components/widgets/countdown-widget";
import { useFamilyItems } from "@/hooks/use-family-items";
import { cn } from "@/lib/utils";
import { CATEGORY_KEYS, PEEK_DAYS, PEEK_GROUPS, isCategoryKey, peekGroups, type CategoryKey } from "@/lib/family-categories";

/** How far back an undone task still counts as overdue. */
const OVERDUE_DAYS = 30;
/** Countdown chips: big dates this far ahead. */
const COUNTDOWN_DAYS = 60;

/**
 * Gravitt family fork (BUILD_PLAN Phase 9): the "coming up" deadlines peek.
 * Deadlines of the next two weeks -- tasks with a due day and calendar
 * entries that say something is due -- grouped Overdue / This week / Next
 * week, coloured by category, with whose it is. Above them, countdown chips
 * for the big dates (the board's own countdowns, which Claude can add with
 * add_countdown).
 *
 * `?display=tv` draws it at 10-foot size in three columns for the living
 * room TV (and the Fire TV app); `?c=school` narrows it to one category.
 */
export default function ComingUpPage() {
  const params = useSearchParams();
  const tv = params.get("display") === "tv";
  const raw = params.get("c");
  const only: CategoryKey | null = isCategoryKey(raw) ? raw : null;

  const { items, peopleById, todayKey, isLoading, error, refetch } = useFamilyItems({ back: OVERDUE_DAYS, ahead: PEEK_DAYS });
  const groups = useMemo(
    () => peekGroups(only ? items.filter((i) => i.category === only) : items, todayKey, OVERDUE_DAYS),
    [items, only, todayKey],
  );
  const total = groups.overdue.length + groups.thisWeek.length + groups.nextWeek.length;

  const { sorted: countdowns, daysLeft } = useCountdowns();
  const chips = countdowns.filter((c) => daysLeft(c) <= COUNTDOWN_DAYS);

  return (
    <main id="main-content" className={cn("min-h-page safe-area-inset", tv ? "p-8" : "p-4 md:p-8")}>
      <div className="page-gradient" />
      <div className={cn("relative z-10 mx-auto", tv ? "max-w-none" : "max-w-4xl")}>
        {tv ? (
          <h1 className="mb-6 flex items-center gap-4 font-display text-5xl font-light">
            <AlarmClock className="size-12" strokeWidth={1.5} aria-hidden="true" /> Coming up
            <span className="text-3xl text-muted-foreground">{format(new Date(`${todayKey}T00:00:00`), "EEEE, MMMM d")}</span>
          </h1>
        ) : (
          <PageHeader
            icon={AlarmClock}
            title="Coming up"
            subtitle={`Deadlines in the next ${PEEK_DAYS} days`}
            backHref="/"
            backLabel="Home"
            actions={
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href="/daily-summary">
                    <Mail className="size-4" aria-hidden="true" /> Daily summary
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/categories">
                    <LayoutList className="size-4" aria-hidden="true" /> Categories
                  </Link>
                </Button>
              </div>
            }
          />
        )}

        {chips.length > 0 && (
          <ul className={cn("mb-6 flex flex-wrap gap-2", tv && "gap-4")} aria-label="Countdowns">
            {chips.map((c) => {
              const days = daysLeft(c);
              return (
                <li
                  key={c.id}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border border-border/70 bg-card px-3 py-1",
                    tv ? "text-2xl px-5 py-2" : "text-sm",
                  )}
                >
                  <span aria-hidden="true">{c.icon}</span>
                  <span className="font-display font-medium tabular-nums">{days === 0 ? "Today" : days === 1 ? "1 day" : `${days} days`}</span>
                  <span className="text-muted-foreground">{days === 0 ? c.title : `to ${c.title}`}</span>
                </li>
              );
            })}
          </ul>
        )}

        {!tv && (
          <div className="mb-6 flex flex-wrap gap-2" aria-label="Filter by category">
            <Button asChild size="sm" variant={only ? "outline" : "default"}>
              <Link href="/coming-up" replace scroll={false}>All</Link>
            </Button>
            {CATEGORY_KEYS.map((k) => (
              <Link key={k} href={`/coming-up?c=${k}`} replace scroll={false} aria-current={only === k ? "true" : undefined}
                className={cn("rounded-full", only === k && "ring-2 ring-primary")}>
                <CategoryChip category={k} />
              </Link>
            ))}
          </div>
        )}

        {error ? (
          <ErrorState message="The calendar could not be loaded." onRetry={refetch} />
        ) : isLoading ? (
          <>
            <ItemsSkeleton large={tv} />
            <LoadingStatus />
          </>
        ) : total === 0 ? (
          <div className={cn("flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-6", tv ? "text-3xl" : "text-base")}>
            <CheckCircle2 className={cn("shrink-0 text-green-500", tv ? "size-10" : "size-6")} aria-hidden="true" />
            Nothing due in the next {PEEK_DAYS} days.
          </div>
        ) : (
          <div className={cn(tv ? "grid grid-cols-3 gap-8" : "space-y-6")}>
            {PEEK_GROUPS.map(({ key, label }) => {
              const list = groups[key];
              if (!tv && list.length === 0) return null;
              return (
                <section key={key} data-testid={`peek-${key}`}>
                  <h2
                    className={cn(
                      "mb-3 flex items-center gap-2",
                      tv ? "font-display text-3xl font-medium" : TYPE.section,
                      key === "overdue" && list.length > 0 && "text-destructive",
                    )}
                  >
                    {label}
                    <span className={cn("rounded-full bg-muted px-2 tabular-nums text-muted-foreground", tv ? "text-xl" : "text-sm")}>
                      {list.length}
                    </span>
                  </h2>
                  {list.length === 0 ? (
                    <p className={cn("text-muted-foreground", tv ? "text-xl" : "text-sm")}>Nothing here.</p>
                  ) : (
                    <ul className={cn("space-y-2", tv && "space-y-3")}>
                      {list.map((item) => (
                        <FamilyItemRow
                          key={item.key}
                          item={item}
                          person={item.personId ? peopleById.get(item.personId) : undefined}
                          today={todayKey}
                          large={tv}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
