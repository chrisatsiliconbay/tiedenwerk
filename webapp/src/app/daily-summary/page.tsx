"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2, Mail, Printer } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ErrorState } from "@/components/error-state";
import { LoadingStatus } from "@/components/loading-status";
import { Button } from "@/components/ui/button";

const SEND_ERRORS: Record<string, string> = {
  not_configured: "Email is not set up on the server yet. See family/daily-summary/README.md.",
  sign_in_refused: "Gmail refused the sign-in. Check the address and the app password on the server.",
  no_connection: "The server could not reach Gmail. Try again in a few minutes.",
  refused: "Gmail did not accept the message. Check the addresses on the server.",
  rate_limited: "It was just sent a few times. Try again in ten minutes.",
  not_operator: "Only the family that runs this server can send the email.",
};

/**
 * Gravitt family fork (BUILD_PLAN Phase 5): today's summary, exactly as the
 * morning email has it, to print, save as a PDF, download or email now.
 * English only, like the fork's other screens.
 */
export default function DailySummaryPage() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(600);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const summary = useQuery({
    queryKey: ["daily-summary"],
    queryFn: async () => {
      const res = await fetch("/api/daily-summary");
      if (!res.ok) throw new Error(`daily summary: ${res.status}`);
      return res.text();
    },
    staleTime: 0,
  });

  async function send() {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch("/api/daily-summary", { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { sent?: number; refused?: number; error?: string };
      if (!res.ok) setResult({ ok: false, text: SEND_ERRORS[body.error ?? ""] ?? "The email could not be sent. Try again." });
      else {
        const n = body.sent ?? 0;
        const refused = body.refused ? ` ${body.refused} could not be reached.` : "";
        setResult({ ok: !body.refused, text: `Sent to ${n} ${n === 1 ? "address" : "addresses"}.${refused}` });
      }
    } catch {
      setResult({ ok: false, text: "The email could not be sent. Try again." });
    } finally {
      setSending(false);
    }
  }

  return (
    <main id="main-content" className="min-h-page safe-area-inset p-4 md:p-8">
      <div className="page-gradient" />
      <div className="relative z-10 mx-auto max-w-3xl">
        <PageHeader icon={Mail} title="Daily summary" subtitle="What the morning email says" backHref="/coming-up" backLabel="Coming up" />
        <div className="mb-4 mt-4 flex flex-wrap gap-2">
          <Button onClick={() => frame.current?.contentWindow?.print()} disabled={!summary.data}>
            <Printer aria-hidden="true" /> Print or save as PDF
          </Button>
          <Button asChild variant="outline">
            <a href="/api/daily-summary?download=1" download>
              <Download aria-hidden="true" /> Download
            </a>
          </Button>
          <Button variant="outline" onClick={() => void send()} disabled={sending}>
            {sending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Mail aria-hidden="true" />} Email it now
          </Button>
        </div>
        <p role="status" className={result ? `mb-4 text-sm ${result.ok ? "text-muted-foreground" : "text-destructive"}` : "sr-only"}>
          {result?.text}
        </p>
        {summary.error ? (
          <ErrorState message="The summary could not be loaded." onRetry={() => void summary.refetch()} />
        ) : !summary.data ? (
          <LoadingStatus />
        ) : (
          // No scripts in the frame: the document has none, and never may.
          <iframe
            ref={frame}
            title="Today's summary"
            sandbox="allow-same-origin allow-modals"
            srcDoc={summary.data}
            onLoad={() => setHeight(frame.current?.contentDocument?.documentElement.scrollHeight ?? 600)}
            className="w-full rounded-2xl border border-border/70 bg-white"
            style={{ height }}
          />
        )}
      </div>
    </main>
  );
}
