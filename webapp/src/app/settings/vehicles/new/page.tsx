"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Car, Check } from "lucide-react";
import { useSaveVehicle } from "@/hooks/use-vehicles";
import { VEHICLE_DRIVERS } from "@/plugins/vehicles/drivers/registry";
import type { Json } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { PinNotEnteredError, useSettingsPinRetry } from "@/components/settings/settings-pin-retry";

export default function NewVehiclePage() {
  const t = useTranslations("settings.vehicles");
  const tSettings = useTranslations("settings");
  const tComponents = useTranslations("components");
  const router = useRouter();
  const { mutateAsync: save } = useSaveVehicle();
  const [vendor, setVendor] = useState<string>(VEHICLE_DRIVERS[0]?.id ?? "");
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  // A car created with control on needs the settings PIN.
  const { withSettingsPin, pinPrompt } = useSettingsPinRetry();

  async function handleCreate() {
    setBusy(true);
    try {
      const driver = VEHICLE_DRIVERS.find((d) => d.id === vendor);
      const input = {
        vendor: vendor as "tesla" | "generic-ev",
        nickname:
          nickname.trim() ||
          (driver ? t(`driver.${driver.id as "tesla" | "generic-ev"}`) : "Vehicle"),
        config: (driver?.defaultConfig ?? {}) as Json,
      };
      const created = await withSettingsPin(() => save(input));
      router.replace(`/settings/vehicles/${created.id}`);
    } catch (err) {
      toast.error(err instanceof PinNotEnteredError ? t("notSavedNoPin") : t("createFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main-content" className="min-h-page p-4 md:p-8 md:pt-20 relative safe-area-inset">
      <div className="relative z-10 max-w-2xl mx-auto flex flex-col gap-6">
        <PageHeader
          icon={Car}
          title={t("addVehicle")}
          backHref="/settings/vehicles"
          backLabel={tComponents("backTo", { target: tSettings("itemVehiclesLabel") })}
        />

        <Card>
          <div className="flex flex-col gap-5 p-4 sm:p-6">
            <div className="flex flex-col gap-2">
              <Label htmlFor="vehicle-nickname">{t("nickname")}</Label>
              <Input
                id="vehicle-nickname"
                className="h-11"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t("nicknamePlaceholder")}
              />
            </div>

            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-medium">{t("vendor")}</legend>
              <div className="flex flex-col gap-2">
                {VEHICLE_DRIVERS.map((d) => {
                  const Icon = d.icon;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={vendor === d.id}
                      onClick={() => setVendor(d.id)}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                        vendor === d.id
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <Icon className="size-5 shrink-0" />
                      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                        <div className="font-medium">
                          {t(`driver.${d.id as "tesla" | "generic-ev"}`)}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {t(`driverDescription.${d.id as "tesla" | "generic-ev"}`)}
                        </div>
                      </div>
                      {vendor === d.id && <Check aria-hidden="true" className="size-5 shrink-0 text-primary" />}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <Button onClick={handleCreate} disabled={busy} className="min-h-11 w-full">
              {busy ? t("creating") : t("create")}
            </Button>
          </div>
        </Card>
      </div>
      {pinPrompt}
    </main>
  );
}
