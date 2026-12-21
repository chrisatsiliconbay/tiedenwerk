import { expect, test } from "@playwright/test";
import { eventItem, taskItem } from "../src/lib/family-categories";
import { buildDailySummary, needsDriver, type SummaryItem } from "../src/lib/daily-summary/build";
import { inSendWindow, sendMinute, summaryConfig } from "../src/lib/daily-summary/config";
import { summaryHtml, summarySubject, summaryText } from "../src/lib/daily-summary/render";
import { MAX_ATTEMPTS, nextClaim, parseState, sendFailure, STALE_SENDING_MS } from "../src/lib/daily-summary/send";

/**
 * Gravitt family fork (lib/daily-summary): what the morning email says, when
 * it goes out, and that it goes out once. No stack and no mail server.
 */

const TODAY = "2026-12-21";

function event(title: string, day: string, opts: { time?: string; lastDay?: string; description?: string; location?: string; person?: string } = {}): SummaryItem {
  const item = eventItem(
    { id: title, title, description: opts.description, location: opts.location },
    day,
    opts.time ? new Date(`${day}T${opts.time}:00`) : null,
  );
  return { ...item, lastDay: opts.lastDay ?? day, person: opts.person ?? null };
}

function task(title: string, day: string, recurrence = "once"): SummaryItem {
  const item = taskItem({ id: title, title, recurrence }, day);
  if (!item) throw new Error("no task");
  return { ...item, lastDay: day, person: null };
}

test.describe("what it says", () => {
  test("today and tomorrow have their events in order and the tasks due that day", () => {
    const s = buildDailySummary([
      event("Sports: Practice", TODAY, { time: "17:00" }),
      event("Dr. appts: Dentist", TODAY, { time: "09:30" }),
      event("Winter break", "2026-12-19", { lastDay: "2027-01-03" }),
      event("School: Concert", "2026-12-22", { time: "18:00" }),
      event("Sports: Game", "2026-12-24", { time: "10:00" }),
      task("Chores: Trash", TODAY),
    ], TODAY, "Gravitt");
    expect(s.today.events.map((i) => i.title)).toEqual(["Winter break", "Dentist", "Practice"]);
    expect(s.today.tasks.map((i) => i.title)).toEqual(["Trash"]);
    expect(s.tomorrow.day).toBe("2026-12-22");
    expect(s.tomorrow.events.map((i) => i.title)).toEqual(["Winter break", "Concert"]);
    // A game is not a deadline.
    expect(s.comingUp).toEqual([]);
  });

  test("coming up is by category, overdue first, without what today and tomorrow already say", () => {
    const s = buildDailySummary([
      event("School: Field trip form due", "2026-12-28"),
      task("School: Library book", "2026-12-19"),
      task("School: Forgotten long ago", "2026-10-01"),
      event("School: Fees due", "2026-12-18"),
      event("Sports: Registration deadline", "2027-01-03"),
      event("Sports: Too far off, due", "2027-01-04"),
      event("School: Picture form due", TODAY),
      task("Meals: Thaw chicken", "2026-12-22"),
      task("Call grandma", "2026-12-23"),
    ], TODAY, "Gravitt");
    expect(s.comingUp.map((g) => [g.label, g.items.map((i) => i.title)])).toEqual([
      ["School", ["Library book", "Field trip form due"]],
      ["Sports", ["Registration deadline"]],
      ["Other", ["Call grandma"]],
    ]);
    const html = summaryHtml(s);
    expect(html).toContain("2 days late");
    expect(html).toContain("In 7 days");
  });

  test("says who drives, and when nobody does", () => {
    const covered = event("Sports: Practice", TODAY, { time: "17:00", description: "Driver: Mom" });
    const open = event("Dr. appts: Dentist", TODAY, { time: "09:30" });
    expect(needsDriver(covered)).toBe(false);
    expect(needsDriver(open)).toBe(true);
    expect(needsDriver(event("Sports: Registration deadline", TODAY))).toBe(false);
    const text = summaryText(buildDailySummary([covered, open], TODAY, "Gravitt"));
    expect(text).toContain("- 9:30 AM: Dr. appts: Dentist (No driver yet)");
    expect(text).toContain("- 5:00 PM: Sports: Practice (Mom drives)");
  });

  test("names whose it is, unless the title does", () => {
    const text = summaryText(buildDailySummary([
      event("Sports: Connor – practice", TODAY, { time: "17:00", description: "Driver: Dad", person: "Connor" }),
      event("School: Concert", TODAY, { time: "18:00", person: "Connor" }),
    ], TODAY, "Gravitt"));
    expect(text).toContain("Connor – practice (Dad drives)");
    expect(text).toContain("Concert (Connor)");
  });

  test("a title from somebody else's calendar stays text", () => {
    const html = summaryHtml(buildDailySummary([
      event('<img src=x onerror="alert(1)">', TODAY, { location: "<script>x</script>", person: "A&B" }),
      event("School: <b>form</b> due", "2026-12-28"),
    ], TODAY, "<i>G</i>"));
    expect(html).not.toMatch(/<img|<script|<b>|<i>/);
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).toContain("A&amp;B");
  });

  test("subject and an empty day", () => {
    const s = buildDailySummary([event("Sports: Practice", TODAY, { time: "17:00" }), task("Trash", TODAY), task("Dishes", TODAY)], TODAY, "Gravitt");
    expect(summarySubject(s)).toBe("Mon, Dec 21: 1 event, 2 tasks");
    const empty = buildDailySummary([], TODAY, "Gravitt");
    expect(summarySubject(empty)).toBe("Mon, Dec 21: nothing planned");
    expect(summaryHtml(empty)).toContain("The Gravitt Family");
    expect(summaryText(empty)).toContain("Nothing planned.");
  });
});

test.describe("settings", () => {
  const env = { SUMMARY_GMAIL_USER: "family@example.com", SUMMARY_GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop", SUMMARY_EMAIL_TO: "a@example.com, b@example.com" };

  test("reads the app password as Google shows it, and several addresses", () => {
    expect(summaryConfig(env)).toEqual({
      ok: true,
      mail: { host: "smtp.gmail.com", port: 465, user: "family@example.com", pass: "abcdefghijklmnop", to: ["a@example.com", "b@example.com"] },
    });
  });

  test("names what is missing, never a value", () => {
    expect(summaryConfig({})).toEqual({ ok: false, missing: ["SUMMARY_GMAIL_USER", "SUMMARY_GMAIL_APP_PASSWORD", "SUMMARY_EMAIL_TO"] });
    expect(summaryConfig({ ...env, SUMMARY_EMAIL_TO: "a@example.com, bob" })).toEqual({ ok: false, missing: ["SUMMARY_EMAIL_TO"] });
  });

  test("the time, and the window after it", () => {
    expect(sendMinute("7:15")).toBe(435);
    expect(sendMinute(undefined)).toBe(390);
    expect(sendMinute("soon")).toBe(390);
    expect([389, 390, 569, 570].map((m) => inSendWindow(m, 390))).toEqual([false, true, true, false]);
  });
});

test.describe("once a day", () => {
  const now = new Date("2026-12-21T11:30:00Z");
  const state = (status: string, attempts = 1, at = now.toISOString()) => parseState({ day: TODAY, status, attempts, at });

  test("a sent day is done, a new day starts over", () => {
    expect(nextClaim(null, TODAY, now)?.attempts).toBe(1);
    expect(nextClaim(state("sent"), TODAY, now)).toBeNull();
    expect(nextClaim(state("sent"), "2026-12-22", now)?.attempts).toBe(1);
  });

  test("a failure is tried again, a few times", () => {
    expect(nextClaim(state("failed"), TODAY, now)?.attempts).toBe(2);
    expect(nextClaim(state("failed", MAX_ATTEMPTS), TODAY, now)).toBeNull();
  });

  test("a run under way is left alone until it is clearly dead", () => {
    expect(nextClaim(state("sending"), TODAY, now)).toBeNull();
    expect(nextClaim(state("sending"), TODAY, new Date(now.getTime() + STALE_SENDING_MS))?.attempts).toBe(2);
  });

  test("a mail error is reported as a kind, not in the server's words", () => {
    expect(sendFailure(Object.assign(new Error("535 family@example.com"), { code: "EAUTH" }))).toBe("sign_in_refused");
    expect(sendFailure(Object.assign(new Error("x"), { code: "ETIMEDOUT" }))).toBe("no_connection");
    expect(sendFailure(new Error("x"))).toBe("refused");
  });
});
