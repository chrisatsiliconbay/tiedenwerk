"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Loader2, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDevices } from "@/hooks/use-queries";
import { LayoutRequestError, useAssignLayout, useLayoutDefaults, useLayouts } from "@/hooks/use-layouts";
import { orientationOf } from "@/lib/layouts/grid";
import { layoutUsage } from "@/lib/layouts/usage";
import type { Layout } from "@/lib/layouts/types";
import type { Device } from "@/types/database";

/**
 * The screens this layout can be put on from the editor: those turned the
 * way it is drawn (or that reported no size), wall screens first. A screen
 * turned the other way would keep showing something else.
 */
export function assignableDevices(devices: Device[], layout: Layout): Device[] {
  const want = orientationOf(layout.width, layout.height);
  const fits = devices.filter(
    (d) => !d.screen || orientationOf(Math.round(d.screen.viewportWidth), Math.round(d.screen.viewportHeight)) === want,
  );
  return [...fits.filter((d) => d.is_kiosk), ...fits.filter((d) => !d.is_kiosk)];
}

/**
 * Above the editor while no screen shows this layout: saving one does not
 * put it on a screen, so say so and offer the screens it can go on.
 */
export function LayoutUnusedNotice({ layout }: { layout: Layout }) {
  const t = useTranslations("settings.layouts.editor.unused");
  const settings = useTranslations("settings");
  const { data: devices } = useDevices();
  const { data: layouts } = useLayouts();
  const { data: defaults } = useLayoutDefaults();
  const assign = useAssignLayout();
  const [picked, setPicked] = useState<string | null>(null);

  // Wait for everything: a notice that flashes up and goes again is worse than none.
  if (!devices || !layouts || !defaults) return null;
  const use = layoutUsage(devices, layouts, defaults).get(layout.id);
  if (!use || use.assigned.length + use.viaDefault.length > 0) return null;

  const options = assignableDevices(devices, layout);
  const target = options.find((d) => d.id === picked) ?? options[0];

  const apply = async () => {
    if (!target) return;
    try {
      await assign.mutateAsync({ deviceId: target.id, layoutId: layout.id });
      toast.success(t("done", { name: target.name }));
    } catch (err) {
      if (err instanceof LayoutRequestError && err.code === "pin_required") return;
      toast.error(t("failed"));
    }
  };

  return (
    <div
      role="status"
      data-testid="editor-unused"
      className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-primary/20 bg-card px-4 py-3 text-sm"
    >
      <div className="flex min-w-0 flex-[1_1_15rem] items-start gap-3">
        <Monitor className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="font-display font-semibold">{t("title")}</h2>
          <p className="text-muted-foreground">{target ? t("text") : t("noScreen")}</p>
        </div>
      </div>
      {!target && (
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/settings/devices">{settings("devices.title")}</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/settings/layouts">{settings("layouts.title")}</Link>
          </Button>
        </div>
      )}
      {target && (
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:max-w-full">
          {options.length > 1 && (
            <Select value={target.id} onValueChange={setPicked} disabled={assign.isPending}>
              <SelectTrigger className="h-auto min-h-11 w-full min-w-0 text-left text-sm sm:w-56" aria-label={t("pick")} data-testid="editor-unused-device">
                <span className="min-w-0 truncate"><SelectValue /></span>
              </SelectTrigger>
              <SelectContent>
                {options.map((d) => (
                  <SelectItem key={d.id} value={d.id} textValue={d.name} className="min-h-11">
                    <span className="block truncate">{d.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {d.is_kiosk && settings("devices.kioskBadge")}
                      {d.is_kiosk && d.screen && " · "}
                      {d.screen && `${Math.round(d.screen.viewportWidth)} × ${Math.round(d.screen.viewportHeight)}`}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button size="sm" className="h-auto min-h-11 w-full sm:w-auto max-w-full whitespace-normal [overflow-wrap:anywhere] gap-2" onClick={() => void apply()} disabled={assign.isPending} data-testid="editor-unused-assign">
            {assign.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {t("assign", { name: target.name })}
          </Button>
        </div>
      )}
    </div>
  );
}
