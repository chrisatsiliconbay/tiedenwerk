/**
 * Gravitt family fork: the daily summary's settings, all from the server's
 * environment (family/daily-summary/summary.env.example). Named SUMMARY_* so
 * they never mean something to upstream. The password is only ever read here
 * and handed to the mail client: never logged, stored or sent to a browser.
 */

export interface SummaryMailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  to: string[];
}

export type SummaryConfig = { ok: true; mail: SummaryMailConfig } | { ok: false; missing: string[] };

export const DEFAULT_SEND_TIME = "06:30";

/** The mail settings, or the names of those that are missing or unusable. */
export function summaryConfig(env: Record<string, string | undefined> = process.env): SummaryConfig {
  const user = (env.SUMMARY_GMAIL_USER ?? "").trim();
  // Google shows an app password as four groups; the spaces are not part of it.
  const pass = (env.SUMMARY_GMAIL_APP_PASSWORD ?? "").replace(/\s+/g, "");
  const to = (env.SUMMARY_EMAIL_TO ?? "").split(/[,;]/).map((a) => a.trim()).filter(Boolean);
  const port = Number(env.SUMMARY_SMTP_PORT || 465);
  const missing: string[] = [];
  if (!user) missing.push("SUMMARY_GMAIL_USER");
  if (!pass) missing.push("SUMMARY_GMAIL_APP_PASSWORD");
  if (!to.length || to.some((a) => !/^[^\s@<>]+@[^\s@<>]+$/.test(a))) missing.push("SUMMARY_EMAIL_TO");
  if (!Number.isInteger(port) || port < 1 || port > 65535) missing.push("SUMMARY_SMTP_PORT");
  if (missing.length) return { ok: false, missing };
  return { ok: true, mail: { host: env.SUMMARY_SMTP_HOST?.trim() || "smtp.gmail.com", port, user, pass, to } };
}

/** SUMMARY_EMAIL_TIME ("6:30", "06:30") as minutes after midnight; 06:30 when unset or not a time. */
export function sendMinute(raw: string | undefined = process.env.SUMMARY_EMAIL_TIME): number {
  const parse = (t: string) => {
    const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(t.trim());
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  return parse(raw ?? "") ?? (parse(DEFAULT_SEND_TIME) as number);
}

/** How long after its time a summary may still go out (the server was down, Gmail refused). */
export const SEND_WINDOW_MINUTES = 180;

/** Whether the family's clock, `minute` after midnight, is in the sending window. */
export function inSendWindow(minute: number, from: number): boolean {
  return minute >= from && minute < from + SEND_WINDOW_MINUTES;
}
