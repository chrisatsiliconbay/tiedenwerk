import nodemailer from "nodemailer";
import { createAdminClient } from "@/lib/db/server";
import { SETTINGS_KEYS } from "@/lib/settings-keys";
import type { SummaryMailConfig } from "./config";
import type { DailySummary } from "./build";
import { summaryHtml, summarySubject, summaryText } from "./render";

/** Gravitt family fork: sending the daily summary, once a day. */

/**
 * One message to everybody on the list. Port 465 is TLS from the start; any
 * other port must upgrade before the password is sent.
 * Throws when nobody could be reached; answers with the refused addresses.
 */
export async function sendSummary(summary: DailySummary, mail: SummaryMailConfig): Promise<{ refused: number }> {
  const secure = mail.port === 465;
  const transport = nodemailer.createTransport({
    host: mail.host,
    port: mail.port,
    secure,
    requireTLS: !secure,
    auth: { user: mail.user, pass: mail.pass },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  try {
    const info = await transport.sendMail({
      from: { name: "Family calendar", address: mail.user },
      to: mail.to,
      subject: summarySubject(summary),
      text: summaryText(summary),
      html: summaryHtml(summary),
    });
    return { refused: info.rejected?.length ?? 0 };
  } finally {
    transport.close();
  }
}

/** Why a send failed, for the log and the page: a kind, never the server's words (they can quote the address). */
export function sendFailure(err: unknown): "sign_in_refused" | "no_connection" | "refused" {
  const code = (err as { code?: unknown } | null)?.code;
  if (code === "EAUTH") return "sign_in_refused";
  if (["ESOCKET", "ECONNECTION", "ETIMEDOUT", "EDNS", "ETLS"].includes(String(code))) return "no_connection";
  return "refused";
}

// ---------------------------------------------------------------------------
// Once a day. The family's settings row remembers the day last dealt with, so
// a restart does not send twice and a failure is tried again on a later run.

export interface SendState {
  day: string;
  status: "sending" | "sent" | "failed";
  attempts: number;
  at: string;
}

export const MAX_ATTEMPTS = 4;
/** A run still "sending" after this long died on the way: it may be tried again. */
export const STALE_SENDING_MS = 10 * 60_000;

export function parseState(value: unknown): SendState | null {
  const v = value as Partial<SendState> | null;
  if (!v || typeof v !== "object" || typeof v.day !== "string" || typeof v.at !== "string") return null;
  if (v.status !== "sending" && v.status !== "sent" && v.status !== "failed") return null;
  return { day: v.day, status: v.status, attempts: Number(v.attempts) || 0, at: v.at };
}

/** The state to claim today's send with, or null when there is nothing to do. */
export function nextClaim(state: SendState | null, day: string, now: Date): SendState | null {
  const claim = { day, status: "sending" as const, at: now.toISOString() };
  if (!state || state.day !== day) return { ...claim, attempts: 1 };
  if (state.status === "sent" || state.attempts >= MAX_ATTEMPTS) return null;
  if (state.status === "sending" && now.getTime() - Date.parse(state.at) < STALE_SENDING_MS) return null;
  return { ...claim, attempts: state.attempts + 1 };
}

const KEY = SETTINGS_KEYS.dailySummaryState;

/** Claims today's send for this run; null when it is done, under way or given up on. */
export async function claimSend(familyId: string, day: string, now: Date): Promise<SendState | null> {
  const db = createAdminClient();
  const { data: row, error } = await db.from("settings").select("value, updated_at").eq("family_id", familyId).eq("key", KEY).maybeSingle();
  if (error) throw error;
  const claim = nextClaim(parseState(row?.value), day, now);
  if (!claim) return null;
  const value = { ...claim };
  if (!row) {
    const { error: insertError } = await db.from("settings").insert({ family_id: familyId, key: KEY, value });
    // Another run was first: it sends.
    if (insertError?.code === "23505") return null;
    if (insertError) throw insertError;
    return claim;
  }
  const update = db.from("settings").update({ value }).eq("family_id", familyId).eq("key", KEY);
  const { data, error: updateError } = await (row.updated_at === null
    ? update.is("updated_at", null)
    : update.eq("updated_at", row.updated_at)
  ).select("id");
  if (updateError) throw updateError;
  return data?.length ? claim : null;
}

export async function finishSend(familyId: string, claim: SendState, status: "sent" | "failed"): Promise<void> {
  const { error } = await createAdminClient()
    .from("settings")
    .update({ value: { ...claim, status } })
    .eq("family_id", familyId)
    .eq("key", KEY);
  if (error) throw error;
}
