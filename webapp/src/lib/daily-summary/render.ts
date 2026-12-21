import { format } from "date-fns";
import { categoryInfo, whenLabel } from "@/lib/family-categories";
import { needsDriver, OTHER_COLOR, type DailySummary, type SummaryDay, type SummaryItem } from "./build";

/**
 * Gravitt family fork: the daily summary as an email (HTML and plain text)
 * and as the page that is printed or downloaded. One HTML document for all
 * three. Mail apps drop stylesheets, so every style is inline and the layout
 * is tables; nothing is loaded from anywhere.
 *
 * Titles come from calendars other people write to: everything goes through
 * `esc`. Pure. e2e/daily-summary.spec.ts covers it.
 */

export function esc(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const dayName = (day: string) => format(new Date(`${day}T00:00:00`), "EEEE, MMMM d");
const shortDay = (day: string) => format(new Date(`${day}T00:00:00`), "EEE, MMM d");
const timeOf = (item: SummaryItem) => (item.time ? format(item.time, "h:mm a") : "All day");

/** "The Gravitt Family", from a family saved as "Gravitt" or in full. */
function familyTitle(name: string): string {
  const n = name.trim();
  if (!n) return "Family";
  return /\s|family/i.test(n) ? n : `The ${n} Family`;
}

export function summarySubject(s: DailySummary): string {
  const events = s.today.events.length;
  const tasks = s.today.tasks.length;
  const counts = [
    events ? `${events} ${events === 1 ? "event" : "events"}` : null,
    tasks ? `${tasks} ${tasks === 1 ? "task" : "tasks"}` : null,
  ].filter(Boolean).join(", ");
  return `${shortDay(s.today.day)}: ${counts || "nothing planned"}`;
}

export function summaryFileName(s: DailySummary): string {
  return `family-summary-${s.today.day}.html`;
}

/** Who (unless the title says so already), who drives and where, for the line under a title. */
function details(item: SummaryItem): string[] {
  const named = !!item.person && item.title.toLowerCase().includes(item.person.toLowerCase());
  return [
    named ? null : item.person,
    item.driver ? `${item.driver} drives` : null,
    item.location,
  ].filter((x): x is string => !!x);
}

const FONT = "font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** `group`: the item is listed under its category, which is then not repeated in front of the title. */
function row(item: SummaryItem, left: string, group?: { late: boolean }): string {
  const color = item.category ? categoryInfo(item.category).color : OTHER_COLOR;
  const late = group?.late ?? false;
  const under = details(item).map(esc).join(" &middot; ");
  const flag = needsDriver(item) ? `<span style="color:#b45309;font-weight:600">No driver yet</span>` : "";
  const line = [under, flag].filter(Boolean).join(" &middot; ");
  const label = item.category && !group ? `<span style="color:#475569">${esc(categoryInfo(item.category).label)}:</span> ` : "";
  return (
    `<tr style="page-break-inside:avoid">` +
    `<td width="92" valign="top" style="padding:8px 10px 8px 12px;border-left:4px solid ${color};${FONT};font-size:14px;line-height:20px;white-space:nowrap;color:${late ? "#b91c1c" : "#475569"}${late ? ";font-weight:600" : ""}">${esc(left)}</td>` +
    `<td valign="top" style="padding:8px 0;${FONT};font-size:16px;line-height:20px;color:#0f172a;word-break:break-word">${label}${esc(item.title)}` +
    (line ? `<div style="font-size:14px;line-height:20px;color:#475569">${line}</div>` : "") +
    `</td></tr><tr><td colspan="2" height="6" style="font-size:0;line-height:6px">&nbsp;</td></tr>`
  );
}

const table = (rows: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">${rows}</table>`;
const heading = (text: string, sub = "") =>
  `<h2 style="margin:28px 0 10px;${FONT};font-size:20px;line-height:26px;color:#0f172a">${esc(text)}${sub ? ` <span style="font-size:15px;font-weight:400;color:#475569">${esc(sub)}</span>` : ""}</h2>`;
const small = (text: string) => `<h3 style="margin:14px 0 6px;${FONT};font-size:14px;line-height:20px;color:#475569">${esc(text)}</h3>`;
const para = (text: string) => `<p style="margin:0;${FONT};font-size:16px;line-height:22px;color:#475569">${esc(text)}</p>`;

function dayHtml(title: string, d: SummaryDay): string {
  let out = heading(title, dayName(d.day));
  if (!d.events.length && !d.tasks.length) return out + para("Nothing planned.");
  if (d.events.length) out += table(d.events.map((i) => row(i, timeOf(i))).join(""));
  if (d.tasks.length) out += small("To do") + table(d.tasks.map((i) => row(i, "Due")).join(""));
  return out;
}

export function summaryHtml(s: DailySummary): string {
  const title = `${familyTitle(s.familyName)}: ${dayName(s.today.day)}`;
  const coming = s.comingUp.length
    ? s.comingUp
        .map((g) => small(g.label) + table(g.items
          .map((i) => row(i, whenLabel(s.today.day, i.day), { late: i.day < s.today.day }))
          .join("")))
        .join("")
    : para("No deadlines in the next two weeks.");
  return (
    `<!doctype html><html lang="en"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light">` +
    `<title>${esc(title)}</title></head>` +
    `<body style="margin:0;padding:0;background:#ffffff">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:24px 16px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;text-align:left"><tr><td>` +
    `<h1 style="margin:0;${FONT};font-size:26px;line-height:32px;color:#0f172a">${esc(familyTitle(s.familyName))}</h1>` +
    dayHtml("Today", s.today) +
    dayHtml("Tomorrow", s.tomorrow) +
    heading("Coming up", "deadlines in the next two weeks") +
    coming +
    `</td></tr></table></td></tr></table></body></html>`
  );
}

function textRow(item: SummaryItem, left: string, withCategory: boolean): string {
  const cat = withCategory && item.category ? `${categoryInfo(item.category).label}: ` : "";
  const extra = [...details(item), needsDriver(item) ? "No driver yet" : null].filter(Boolean).join(", ");
  return `- ${left}: ${cat}${item.title}${extra ? ` (${extra})` : ""}`;
}

function dayText(title: string, d: SummaryDay): string[] {
  const out = [`${title}, ${dayName(d.day)}`];
  if (!d.events.length && !d.tasks.length) out.push("Nothing planned.");
  out.push(...d.events.map((i) => textRow(i, timeOf(i), true)));
  out.push(...d.tasks.map((i) => textRow(i, "Due", true)));
  return [...out, ""];
}

export function summaryText(s: DailySummary): string {
  return [
    familyTitle(s.familyName),
    "",
    ...dayText("Today", s.today),
    ...dayText("Tomorrow", s.tomorrow),
    "Coming up, deadlines in the next two weeks",
    ...(s.comingUp.length
      ? s.comingUp.flatMap((g) => ["", g.label, ...g.items.map((i) => textRow(i, `${whenLabel(s.today.day, i.day)}, ${shortDay(i.day)}`, false))])
      : ["No deadlines."]),
    "",
  ].join("\n");
}
