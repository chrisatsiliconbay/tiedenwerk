"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { AlarmClock, Car, LayoutList } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LoadingStatus } from "@/components/loading-status";
import { TYPE } from "@/components/type-scale";
import { Button } from "@/components/ui/button";
import { CategoryIcon, FamilyItemRow, ItemsSkeleton } from "@/components/family/family-items";
import { useFamilyItems } from "@/hooks/use-family-items";
import { cn } from "@/lib/utils";
import {
  CATEGORIES,
  categoryInfo,
  countByCategory,
  isCategoryKey,
  itemsIn,
  type CategoryKey,
  type FamilyItem,
} from "@/lib/family-categories";

/** How far ahead the category views look. */
const AHEAD_DAYS = 30;

/**
 * Gravitt family fork (BUILD_PLAN Phase 8): the family's events and tasks
 * one category at a time -- Meals, School, Chores, Dr. appts, Sports --
 * for the next 30 days, by day. `?c=sports` opens a category directly.
 * Sports and Dr. appts that say nobody drives are flagged.
 */
export default function CategoriesPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get("c");
  const selected: CategoryKey | null = isCategoryKey(raw) ? raw : null;

  const { items, peopleById, todayKey, isLoading, error, refetch } = useFamilyItems({ back: 0, ahead: AHEAD_DAYS });

  // Today and later only: an overdue task belongs to the peek, not here.
  const upcoming = useMemo(() => items.filter((i) => i.day >= todayKey), [items, todayKey]);
  const counts = useMemo(() => countByCategory(upcoming), [upcoming]);
  const shown = useMemo(
    () => (selected ? itemsIn(upcoming, selected) : itemsIn(upcoming.filter((i) => i.category), null)),
    [upcoming, selected],
  );
  const byDay = useMemo(() => {
    const map = new Map<string, FamilyItem[]>();
    for (const item of shown) map.set(item.day, [...(map.get(item.day) ?? []), item]);
    return [...map.entries()];
  }, [shown]);
  const needsDriver = shown.filter((i) => i.kind === "event" && (i.category === "sports" || i.category === "dr") && !i.driver);

  const pick = (key: CategoryKey | null) => {
    const next = new URLSearchParams(params.toString());
    if (key) next.set("c", key);
    else next.delete("c");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const info = selected ? categoryInfo(selected) : null;

  return (
    <main id="main-content" className="min-h-page p-4 md:p-8 safe-area-inset">
      <div className="page-gradient" />
      <div className="relative z-10 mx-auto max-w-4xl">
        <PageHeader
          icon={LayoutList}
          title={info ? info.label : "Categories"}
          subtitle={`Next ${AHEAD_DAYS} days`}
          backHref="/"
          backLabel="Home"
          actions={
            <Button asChild variant="outline">
              <Link href="/coming-up">
                <AlarmClock className="size-4" aria-hidden="true" /> Coming up
              </Link>
            </Button>
          }
        />

        <div role="tablist" aria-label="Category" className="mb-6 flex flex-wrap gap-2">
          <TabButton active={!selected} onClick={() => pick(null)} color="#64748b" label="All" />
          {CATEGORIES.map((c) => (
            <TabButton
              key={c.key}
              active={selected === c.key}
              onClick={() => pick(c.key)}
              color={c.color}
              label={c.label}
              count={counts[c.key]}
              icon={<CategoryIcon category={c.key} className="size-4" />}
            />
          ))}
        </div>

        {error ? (
          <ErrorState message="The calendar could not be loaded." onRetry={refetch} />
        ) : isLoading ? (
          <>
            <ItemsSkeleton />
            <LoadingStatus />
          </>
        ) : byDay.length === 0 ? (
          <EmptyState
            icon={LayoutList}
            title={info ? `Nothing in ${info.label} for the next ${AHEAD_DAYS} days` : "Nothing filed under a category yet"}
            description={`Start a calendar or task title with its category, like "${info?.label ?? "Sports"}: …", and it shows up here.`}
          />
        ) : (
          <div className="space-y-6">
            {needsDriver.length > 0 && (
              <p className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
                <Car className="size-4 shrink-0 text-amber-600" aria-hidden="true" />
                {needsDriver.length === 1 ? "1 event has" : `${needsDriver.length} events have`} no driver yet. Add
                &quot;Driver: Mom&quot; to the event&apos;s description.
              </p>
            )}
            {byDay.map(([day, list]) => (
              <section key={day}>
                <h2 className={cn("mb-2", TYPE.section)}>
                  {day === todayKey ? "Today" : format(new Date(`${day}T00:00:00`), "EEEE, MMMM d")}
                </h2>
                <ul className="space-y-2">
                  {list.map((item) => (
                    <FamilyItemRow
                      key={item.key}
                      item={item}
                      person={item.personId ? peopleById.get(item.personId) : undefined}
                      today={todayKey}
                      showDay={false}
                      showCategory={!selected}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function TabButton({
  active,
  onClick,
  color,
  label,
  count,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  color: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
        active ? "border-transparent text-white" : "border-border bg-card hover:bg-muted",
      )}
      style={active ? { backgroundColor: color } : { color }}
    >
      {icon}
      <span className={active ? undefined : "text-foreground"}>{label}</span>
      {count !== undefined && count > 0 && (
        <span className={cn("rounded-full px-1.5 text-xs tabular-nums", active ? "bg-white/25" : "bg-muted text-muted-foreground")}>
          {count}
        </span>
      )}
    </button>
  );
}
