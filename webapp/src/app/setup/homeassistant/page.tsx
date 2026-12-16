"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { SecretField } from "@/components/settings/secret-field";
import { House, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { WizardHeading } from "@/components/setup/wizard-heading";
import { WizardProgress } from "@/components/setup/wizard-progress";
import { WizardStepFooter } from "@/components/setup/wizard-step-footer";
import {
  useSaveHomeAssistantSettings,
  useTestHomeAssistantConnection,
} from "@/hooks";
import { errorMessageKey } from "@/lib/user-error";

export default function SetupHomeAssistantPage() {
  const t = useTranslations("setup.homeassistant");
  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [testResult, setTestResult] = useState<
    | { ok: true; locationName: string }
    | { ok: false; message: string }
    | null
  >(null);

  const test = useTestHomeAssistantConnection();
  const save = useSaveHomeAssistantSettings();

  const revision = useRef(0);
  const invalidateTest = () => {
    revision.current += 1;
    setTestResult(null);
  };

  const handleTest = async () => {
    const started = revision.current;
    setTestResult(null);
    const cleanUrl = url.replace(/\/+$/, "");
    try {
      const res = await test.mutateAsync({ url: cleanUrl, access_token: token });
      const locationName: string = res?.config?.location_name ?? "Home Assistant";
      if (started === revision.current) setTestResult({ ok: true, locationName });
    } catch (err) {
      if (started !== revision.current) return;
      console.error("setup/homeassistant: test failed:", err);
      setTestResult({ ok: false, message: t(errorMessageKey(err, { statuses: { 401: "invalidToken" }, fallback: "fail" })) });
    }
  };

  const handleNext = async () => {
    if (!url || !token) return;
    const cleanUrl = url.replace(/\/+$/, "");
    try {
      await save.mutateAsync({ url: cleanUrl, access_token: token });
    } catch (err) {
      console.error("setup/homeassistant: save failed:", err);
      toast.error(t("fail"));
      throw err;
    }
  };

  return (
    <>
      <WizardProgress current="homeassistant" />
      <Card><CardContent className="p-4 sm:p-6 md:p-8">
        <WizardHeading icon={House} title={t("title")} description={t("description")} />

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="ha-url">{t("urlLabel")}</Label>
            <Input
              id="ha-url"
              type="url"
              placeholder={t("urlPlaceholder")}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                invalidateTest();
              }}
            />
          </div>

          <SecretField
            id="ha-token"
            label={t("tokenLabel")}
            value={token}
            onChange={(value) => {
              setToken(value);
              invalidateTest();
            }}
            placeholder={t("tokenPlaceholder")}
            hint={t("tokenHelp")}
            showLabel={t("showToken")}
            hideLabel={t("hideToken")}
          />

          <Button
            variant="outline"
            onClick={handleTest}
            disabled={!url || !token || test.isPending}
            className="h-auto min-h-11 w-full whitespace-normal sm:w-auto sm:self-start"
          >
            {test.isPending ? t("testing") : t("test")}
          </Button>

          {testResult?.ok && (
            <div role="status" className="flex items-center gap-2 rounded-xl bg-secondary/40 p-3 text-sm [overflow-wrap:anywhere] text-success">
              <CheckCircle2 className="size-4" />
              {t("ok", { locationName: testResult.locationName })}
            </div>
          )}
          {testResult && !testResult.ok && (
            <div role="status" className="flex items-center gap-2 rounded-xl bg-secondary/40 p-3 text-sm [overflow-wrap:anywhere] text-destructive">
              <AlertCircle className="size-4" />
              {testResult.message}
            </div>
          )}
        </div>
      </CardContent></Card>

      <WizardStepFooter
        step="homeassistant"
        onNextClick={handleNext}
        disabled={save.isPending}
      />
    </>
  );
}
