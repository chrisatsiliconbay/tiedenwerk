import { NextRequest, NextResponse } from "next/server";
import { requireCronAuth } from "@/lib/cron-auth";
import { createAdminClient } from "@/lib/db/server";
import { familyDateKey, familyTimeZone } from "@/lib/family-time";
import { toFamilyWall } from "@/lib/family-wall-time";
import { isInstallOperator } from "@/lib/install-operator";
import { inSendWindow, sendMinute, summaryConfig } from "@/lib/daily-summary/config";
import { loadDailySummary } from "@/lib/daily-summary/load";
import { claimSend, finishSend, sendFailure, sendSummary } from "@/lib/daily-summary/send";

export const dynamic = "force-dynamic";

/**
 * Gravitt family fork: POST /api/cron/daily-summary, every quarter of an
 * hour. Sends the day's summary once, from SUMMARY_EMAIL_TIME on the family's
 * own clock (so it stays at 6:30 when the clocks change), and tries again for
 * a while when sending fails. Does nothing until the SUMMARY_* settings are
 * there.
 *
 * The addresses belong to the install, so only the install's own family (its
 * operator) is sent: never a second family's calendar to the first's inbox.
 */
export async function POST(request: NextRequest) {
  const denied = await requireCronAuth(request);
  if (denied) return denied;

  const config = summaryConfig();
  if (!config.ok) return NextResponse.json({ sent: 0, skipped: "not_configured", missing: config.missing });

  const db = createAdminClient();
  const { data: families, error } = await db.from("families").select("id");
  if (error) {
    console.error("[daily-summary] could not read the families:", error.message);
    return NextResponse.json({ error: "Failed to read families" }, { status: 500 });
  }

  const now = new Date();
  let sent = 0;
  let failed = 0;
  for (const { id } of families ?? []) {
    const zone = await familyTimeZone(id, db);
    const wall = toFamilyWall(now, zone);
    if (!inSendWindow(wall.getHours() * 60 + wall.getMinutes(), sendMinute())) continue;
    if (!(await isInstallOperator(id))) continue;
    const claim = await claimSend(id, familyDateKey(now, zone), now);
    if (!claim) continue;
    try {
      const { refused } = await sendSummary(await loadDailySummary(id, now), config.mail);
      sent++;
      console.log(`[daily-summary] sent for ${claim.day}${refused ? `, ${refused} address(es) refused` : ""}`);
    } catch (err) {
      failed++;
      console.error(`[daily-summary] attempt ${claim.attempts} for ${claim.day} failed: ${sendFailure(err)}`);
      await finishSend(id, claim, "failed");
      continue;
    }
    // Outside the try: a message that went out is never marked failed, or it would go out twice.
    await finishSend(id, claim, "sent");
  }
  return NextResponse.json({ sent, failed }, { status: failed ? 502 : 200 });
}
