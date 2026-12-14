import { dayListEntries } from "./calendar-day-list";
import type { CalendarEvent } from "./calendar-event";
import { layoutDayEvents } from "./calendar-layout";

const minute = (d: Date) => d.getHours() * 60 + d.getMinutes();

export interface Interval {
  from: number;
  to: number;
}

/** Wall-clock minutes on the selected day. Keep original events for details and edits. */
export function dayTimeline(events: CalendarEvent[], day: Date) {
  const allDay: CalendarEvent[] = [];
  const slots = dayListEntries(events, day).flatMap(({ event, when }) => {
    if (when.kind === "allDay") {
      allDay.push(event);
      return [];
    }
    const from = when.kind === "until" ? 0 : minute(when.start);
    const end = when.kind === "from" || event.end.getDate() !== day.getDate() ? 1440 : minute(event.end);
    const to = Math.max(from + 1, end);
    // A linear clock for column placement, independent of the browser's DST.
    return [{ id: event.id, original: event, from, to, start: new Date(from * 60000), end: new Date(to * 60000) }];
  });
  const placements = layoutDayEvents(slots, 0);
  const gaps: Interval[] = [];
  const overlaps: Interval[] = [];
  let last = placements[0]?.event.from ?? 0;
  for (const { event: { from, to } } of placements) {
    if (from > last) gaps.push({ from: last, to: from });
    if (from < last) {
      const previous = overlaps.at(-1);
      const until = Math.min(last, to);
      if (previous && previous.to >= from) previous.to = Math.max(previous.to, until);
      else overlaps.push({ from, to: until });
    }
    last = Math.max(last, to);
  }
  const firstHour = Math.max(0, Math.floor((placements[0]?.event.from ?? 0) / 60) - 1);
  const hours = Array.from({ length: Math.ceil(last / 60) - firstHour }, (_, i) => (firstHour + i) * 60);
  const lines = [...new Set([...hours, ...slots.flatMap(s => [s.from, s.to])])].sort((a, b) => a - b);
  return { allDay, placements, hours, lines, gaps, overlaps };
}
