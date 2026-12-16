"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRight, Gamepad2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { GameArt, GAME_ART_BG } from "@/plugins/games/game-art";
import { GAMES } from "@/plugins/games/catalog";

/**
 * Settings → Games: the shelf list. The games are built into the
 * app, so there is nothing to configure and nothing to host.
 */
export default function GamesSettingsPage() {
  const t = useTranslations("settings.games");
  const tg = useTranslations("games");

  return (
    <main id="main-content" className="min-h-page p-4 md:p-8 md:pt-20 relative safe-area-inset">
      <div className="relative z-10 max-w-2xl mx-auto space-y-6">
        <PageHeader title={t("title")} icon={Gamepad2} />

        <p className="text-sm text-muted-foreground">{t("intro")}</p>

        <Card id="library" data-setting="library" className="gap-0 p-2 sm:p-3">
          <h3 className="px-2 py-2 font-medium">{t("libraryHeading")}</h3>
          {GAMES.map((game) => (
            <Link
              key={game.id}
              href={game.href}
              className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span
                aria-hidden="true"
                className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl sm:size-16 [&>svg]:size-[88%]"
                style={{ backgroundColor: GAME_ART_BG[game.id] }}
              >
                <GameArt id={game.id} />
              </span>
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <span className="block font-medium">{tg(`${game.id}.name`)}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{tg(`${game.id}.tagline`)}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          ))}
        </Card>
      </div>
    </main>
  );
}
