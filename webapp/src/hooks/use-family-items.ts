"use client";

import { useMemo } from "react";
import { useEvents, usePeople, useTodos } from "@/hooks/use-queries";
import { useToday } from "@/hooks/use-today";
import { useFamilyTime } from "@/hooks/use-family-time";
import { eventLocalFirstDay } from "@/lib/all-day";
import { addDays, toLocalDateKey } from "@/lib/local-date";
import { fromFamilyWall } from "@/lib/family-wall-time";
import { matchPersonByName } from "@/lib/calendar-person-matcher";
import { todoDueKey } from "@/lib/todo-due";
import { eventItem, taskItem, type FamilyItem } from "@/lib/family-categories";
import type { Person } from "@/types/database";

/**
 * Gravitt family fork: the family's events from `back` days ago to `ahead`
 * days from now, and its open tasks with a due day, as FamilyItems
 * (lib/family-categories.ts). Shared by /categories and /coming-up.
 */
export function useFamilyItems({ back, ahead }: { back: number; ahead: number }) {
  const today = useToday();
  const time = useFamilyTime();
  const todayKey = toLocalDateKey(new Date(today));
  const first = addDays(todayKey, -back);
  const last = addDays(todayKey, ahead + 1);
  // The range's instants are the family's midnights.
  const start = fromFamilyWall(new Date(`${first}T00:00:00`), time.zone).toISOString();
  const end = fromFamilyWall(new Date(`${last}T00:00:00`), time.zone).toISOString();

  const events = useEvents(start, end);
  const todos = useTodos();
  const people = usePeople();

  const items = useMemo<FamilyItem[]>(() => {
    const family = (people.data ?? []).map((p) => ({ id: p.id, name: p.name }));
    const match = (title: string) => matchPersonByName(title, family);
    const now = time.now();
    const out: FamilyItem[] = [];
    for (const e of events.data ?? []) {
      if (e.calendar?.is_holidays || e.calendar?.is_waste_collection) continue;
      const day = eventLocalFirstDay(e, time.zone);
      const at = e.all_day ? null : time.toWall(e.start_at);
      out.push(eventItem(e, day, at, match));
    }
    for (const t of todos.data ?? []) {
      const item = taskItem(t, todoDueKey(t, now, todayKey, time.zone), match);
      if (item) out.push(item);
    }
    return out;
  }, [events.data, todos.data, people.data, time, todayKey]);

  const peopleById = useMemo(() => new Map<string, Person>((people.data ?? []).map((p) => [p.id, p])), [people.data]);

  return {
    items,
    peopleById,
    todayKey,
    isLoading: events.isLoading || todos.isLoading,
    error: events.error ?? todos.error,
    refetch: () => {
      void events.refetch();
      void todos.refetch();
    },
  };
}
