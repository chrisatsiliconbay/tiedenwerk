import { createAdminClient } from "@/lib/db/server";
import { ALL_DAY_PAD_MS, allDayDays, eventLocalFirstDay, overlapsRange } from "@/lib/all-day";
import { matchPersonByName } from "@/lib/calendar-person-matcher";
import { eventItem, PEEK_DAYS, taskItem } from "@/lib/family-categories";
import { addDays, familyDateKey, familyTimeZone } from "@/lib/family-time";
import { familyDayKeyOf, fromFamilyWall, toFamilyWall } from "@/lib/family-wall-time";
import { VISIBLE_CALENDARS } from "@/lib/google-calendar-reconcile";
import { todoDueKey } from "@/lib/todo-due";
import { buildDailySummary, type DailySummary, type SummaryItem } from "./build";

/**
 * Gravitt family fork: one family's daily summary, read on the server. The
 * same events and tasks hooks/use-family-items.ts gives the pages. The admin
 * client bypasses row-level security, so every read names the family (events
 * through the family's calendars) and leaves out the recycle bin.
 */
export async function loadDailySummary(familyId: string, now: Date = new Date()): Promise<DailySummary> {
  const db = createAdminClient();
  const zone = await familyTimeZone(familyId, db);
  const today = familyDateKey(now, zone);
  const lastDay = addDays(today, PEEK_DAYS - 1);
  const start = fromFamilyWall(new Date(`${today}T00:00:00`), zone);
  const end = fromFamilyWall(new Date(`${addDays(lastDay, 1)}T00:00:00`), zone);

  const [family, people, calendars, todos] = await Promise.all([
    db.from("families").select("name").eq("id", familyId).maybeSingle(),
    db.from("people").select("id, name").eq("family_id", familyId).is("deleted_at", null),
    db.from("calendars").select("id, person_id, is_holidays, is_waste_collection").eq("family_id", familyId).or(VISIBLE_CALENDARS),
    db.from("todos").select("*").eq("family_id", familyId).is("deleted_at", null),
  ]);
  for (const r of [family, people, calendars, todos]) if (r.error) throw r.error;

  const shown = (calendars.data ?? []).filter((c) => !c.is_holidays && !c.is_waste_collection);
  const calendarById = new Map(shown.map((c) => [c.id, c]));
  const events = shown.length
    ? await db
        .from("events")
        .select("id, calendar_id, title, description, location, start_at, end_at, all_day, starts_on, ends_on, person_id")
        .in("calendar_id", shown.map((c) => c.id))
        // All-day events are matched by their days: read wider, then keep what overlaps.
        .lt("start_at", new Date(end.getTime() + ALL_DAY_PAD_MS).toISOString())
        .gt("end_at", new Date(start.getTime() - ALL_DAY_PAD_MS).toISOString())
        .order("start_at", { ascending: true })
    : { data: [], error: null };
  if (events.error) throw events.error;

  const members = (people.data ?? []).map((p) => ({ id: p.id, name: p.name }));
  const names = new Map(members.map((p) => [p.id, p.name]));
  const match = (title: string) => matchPersonByName(title, members);
  const items: SummaryItem[] = [];

  for (const e of events.data ?? []) {
    if (!overlapsRange(e, { firstDay: today, lastDay, start, end }, zone)) continue;
    const item = eventItem(
      { ...e, calendar: calendarById.get(e.calendar_id) },
      eventLocalFirstDay(e, zone),
      e.all_day ? null : toFamilyWall(e.start_at, zone),
      match,
    );
    // An event that ends at midnight does not cover the day that begins then.
    const endAt = Math.max(Date.parse(e.start_at), Date.parse(e.end_at) - 1);
    const last = allDayDays(e, zone)?.last ?? familyDayKeyOf(endAt, zone);
    items.push({ ...item, lastDay: last, person: item.personId ? names.get(item.personId) ?? null : null });
  }
  for (const t of todos.data ?? []) {
    const item = taskItem(t, todoDueKey(t, now, today, zone), match);
    if (item) items.push({ ...item, lastDay: item.day, person: item.personId ? names.get(item.personId) ?? null : null });
  }
  return buildDailySummary(items, today, family.data?.name ?? "");
}
