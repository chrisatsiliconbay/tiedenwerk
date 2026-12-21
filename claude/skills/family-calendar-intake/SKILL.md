---
name: family-calendar-intake
description: Use when a parent shares a photo, screenshot, PDF or text of a schedule, flyer, appointment or menu to add to the family Kinboard calendar.
---

# Family calendar intake

Turn a schedule photo or text into clean, categorized calendar items, get the parent's OK, then save through the Kinboard connector.

## Family
- Dad (Chris), Mom, kid age 14, kid age 11. Use the names and colors Kinboard returns from its family/members tool; ask once if a name is ambiguous.
- Timezone: America/New_York.

## Categories (every item gets exactly one)
Start every title with its category and a colon, exactly as in the first column: `Sports: Connor – Game vs Eagles`, `Dr. appts: Dentist cleaning`. The board files items by this prefix (its Categories and Coming up pages); a title without it shows up nowhere but the calendar.
| Category | Typical sources | Default reminder |
|---|---|---|
| Meals | menus, recipes, meal plans | day of, 3 pm (prep/thaw) |
| School | flyers, newsletters, syllabi, school calendars | 1 day before |
| Chores | chore charts, verbal lists | due time |
| Dr. appts | appointment cards, portal screenshots | 1 day + 2 hours before |
| Sports | team schedules, league emails | 1 day + 90 min before |

## Steps
1. **Read everything** in the image or text. Note the source (e.g. "Lincoln MS flyer").
2. **Split each item into an Event or a Deadline.**
   - Event: something that happens at a time and place (game, appointment, early dismissal).
   - Deadline: something due by a date (form, payment, registration, homework, refill, snack duty sign-up). Link it to its event when there is one.
3. **Fill fields** for each item: title, category, person(s), date, start/end or due time, location, who drives (Sports and Dr. appts), notes. Infer the year from context; if a date is unclear, mark it with ? instead of guessing.
4. **Check against the calendar** with the Kinboard read tools for that date range: flag duplicates already on the calendar, overlaps for the same person, and Sports/Dr. events with no driver.
5. **Show a review table before saving**, one row per item, numbered:
   `# | Type | Category | Who | When | Where | Driver | Notes/flags`
   Then one line: "Reply 'save all', 'save 1,3,4', or tell me what to change (e.g. '2 is Sports, driver Mom')."
6. **Wait for the parent's answer.** Never save without it. Apply edits and re-show only changed rows.
7. **Save** with the Kinboard MCP write tools (`create_calendar_event`, `create_task` / `create_tasks`), titles prefixed with the category and the default reminder. Skip duplicates.
   - Events: `create_calendar_event`. Put who drives in the description as its own line, `Driver: Mom`; the board shows it and flags Sports and Dr. appts without one.
   - Deadlines: `create_task` with `due_date` (and the person), e.g. `School: Field trip permission slip`. On Google Calendar instead, an all-day event on the due day whose title says it is due: `School: Field trip permission slip due`. Either way it lands in the board's "Coming up" peek.
   - Big dates (winter break, a tournament weekend): also `add_countdown`, so they get a countdown chip.
8. **Confirm** in one short list: what was saved, what was skipped, and any open flags (missing driver, unclear date).

## Rules
- Recurring schedules (practices every Tue/Thu): create one recurring event with an end date, not dozens of single events.
- Tournaments over several days: one multi-day event plus separate game times if listed.
- Ignore ads, sponsor logos and boilerplate on flyers.
- If Kinboard asks for family PIN confirmation, tell the parent to approve it on the board or their phone.
- Keep replies short; the parent is usually on a phone.
