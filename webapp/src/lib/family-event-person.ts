import { matchPersonByName, type PersonNameCandidate } from "@/lib/calendar-person-matcher";

/**
 * Gravitt family fork: whether an event is one person's, for the family
 * members' cards on Home (how many events, and "Upcoming events" when a
 * name is tapped).
 *
 * Upstream counts only the person the event is assigned to (its own, else
 * its calendar's). Events on a shared family calendar from Google often have
 * none, or the calendar's owner, so "Sports: Connor – practice" counted for
 * nobody and Connor's card said "No events this week" while the Events card
 * listed three of them. Here an event is also a person's when its title
 * names them, word for word as the calendar sync matches names
 * (matchPersonByName: "Matt" for Matthew, never "Emma" in "Gemma", a shared
 * surname names nobody).
 */
export interface EventPersonFields {
  title?: string | null;
  person_id?: string | null;
  calendar?: { person_id?: string | null } | null;
}

export function isEventFor(event: EventPersonFields, personId: string, people: readonly PersonNameCandidate[]): boolean {
  if ((event.person_id || event.calendar?.person_id) === personId) return true;
  return !!event.title && matchPersonByName(event.title, [...people]) === personId;
}
