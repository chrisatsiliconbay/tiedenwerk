import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/require-session";
import { logApiError } from "@/lib/api-error";
import { hitLimit } from "@/lib/rate-limit";
import { isInstallOperator } from "@/lib/install-operator";
import { summaryConfig } from "@/lib/daily-summary/config";
import { loadDailySummary } from "@/lib/daily-summary/load";
import { summaryFileName, summaryHtml } from "@/lib/daily-summary/render";
import { sendFailure, sendSummary } from "@/lib/daily-summary/send";

export const dynamic = "force-dynamic";

/**
 * Gravitt family fork: GET /api/daily-summary, today's summary of the
 * session's own family as an HTML document; `?download=1` as a file.
 */
export async function GET(request: NextRequest) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;
  try {
    const summary = await loadDailySummary(auth.session.familyId);
    const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" };
    if (request.nextUrl.searchParams.get("download") === "1") {
      headers["Content-Disposition"] = `attachment; filename="${summaryFileName(summary)}"`;
    }
    return new NextResponse(summaryHtml(summary), { headers });
  } catch (err) {
    await logApiError("daily-summary", err);
    return NextResponse.json({ error: "could_not_load" }, { status: 500 });
  }
}

/**
 * POST /api/daily-summary: emails today's summary now, to the addresses in
 * the server's settings only (the request names none). It does not count as
 * the morning's email. The answer says how many addresses, never which.
 */
export async function POST(request: NextRequest) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;
  const { familyId } = auth.session;
  const config = summaryConfig();
  if (!config.ok) return NextResponse.json({ error: "not_configured", missing: config.missing }, { status: 409 });
  if (hitLimit(`daily-summary:${familyId}`, 3, 10 * 60_000).limited) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  try {
    if (!(await isInstallOperator(familyId))) return NextResponse.json({ error: "not_operator" }, { status: 403 });
    const summary = await loadDailySummary(familyId);
    try {
      const { refused } = await sendSummary(summary, config.mail);
      return NextResponse.json({ sent: config.mail.to.length - refused, refused });
    } catch (err) {
      const reason = sendFailure(err);
      console.error(`[daily-summary] sending now failed: ${reason}`);
      return NextResponse.json({ error: reason }, { status: 502 });
    }
  } catch (err) {
    await logApiError("daily-summary", err);
    return NextResponse.json({ error: "could_not_load" }, { status: 500 });
  }
}
