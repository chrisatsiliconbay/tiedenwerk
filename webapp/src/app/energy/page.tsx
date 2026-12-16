"use client";

import { Settings, Zap } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { getDriver } from "@/plugins/energy/drivers/registry";
import { useKeyboardShortcuts, useSwipeNavigation } from "@/hooks";
import { useTranslations } from "next-intl";

const driver = getDriver("generic-ha-energy")!;
const DriverCard = driver.Card;

export default function EnergyPage() {
  useKeyboardShortcuts();
  useSwipeNavigation();
  const t = useTranslations("energy");
  const tCommon = useTranslations("common");

  return (
    <main id="main-content" className="min-h-page p-4 md:p-8 relative safe-area-inset">
      <div className="page-gradient" />
      <div className="relative z-10 max-w-7xl mx-auto flex flex-col gap-6">
        <PageHeader
          icon={Zap}
          title={t("title")}
          backHref="/"
          actions={
            <Button variant="outline" size="sm" className="min-h-11 gap-2 rounded-full" asChild aria-label={t("settingsAria")}>
              <Link href="/settings/energy">
                <Settings className="size-4" />
                {tCommon("settings")}
              </Link>
            </Button>
          }
        />
        <DriverCard />
      </div>
    </main>
  );
}
