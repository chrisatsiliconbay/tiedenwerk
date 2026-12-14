"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { Music } from "lucide-react";
import { useFamilyStore } from "@/stores/family-store";
import { useMediaPlayers } from "@/hooks/use-media-players";
import { useMediaPlayerStates } from "@/hooks/use-media-player-state";
import { PlayerCard } from "@/components/media/player-card";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function MediaPage() {
  const t = useTranslations("media");
  const tCommon = useTranslations("common");
  const { family } = useFamilyStore();
  const { data: players = [] } = useMediaPlayers();
  const states = useMediaPlayerStates(players);

  return (
    <main
      id="main-content"
      className="min-h-page p-4 md:p-8 relative safe-area-inset"
    >
      <div className="page-gradient" />
      <div className="relative z-10 max-w-7xl mx-auto flex flex-col gap-6">
        <PageHeader
          backHref="/"
          icon={Music}
          title={t("title")}
          actions={players.length > 0 && (
            <Button asChild size="sm" variant="outline">
              <Link href="/settings/media-players">{tCommon("settings")}</Link>
            </Button>
          )}
        />
        {players.length === 0 ? (
          <Card className="p-6">
            <p className="font-medium">{t("noPlayers")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("noPlayersHint")}</p>
            <Link href="/settings/media-players" className="mt-3 inline-block text-sm underline">
              {t("addPlayer")}
            </Link>
          </Card>
        ) : (
          <>
            {players.every(p => states[p.id]?.status === "unavailable") && (
              <Card className="flex flex-wrap items-center justify-between gap-3 p-4" role="status">
                <p>{t("offlinePlayers")}</p>
                <Button asChild variant="outline"><Link href="/settings/homeassistant">{t("checkConnection")}</Link></Button>
              </Card>
            )}
            <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {family && players.map((p) => (
                <PlayerCard key={p.id} player={p} state={states[p.id]} familyId={family.id} />
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
