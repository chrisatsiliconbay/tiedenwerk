"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SettingsListFilterProps {
  value: string;
  onChange: (value: string) => void;
  empty: boolean;
}

export function SettingsListFilter({ value, onChange, empty }: SettingsListFilterProps) {
  const t = useTranslations("common");
  const input = useRef<HTMLInputElement>(null);

  function clear() {
    onChange("");
    input.current?.focus();
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={input}
          role="searchbox"
          aria-label={t("filterSettings")}
          placeholder={t("filterSettings")}
          className="h-11 rounded-xl px-10"
          value={value}
          onChange={event => onChange(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Escape" && value) clear();
          }}
        />
        {value && (
          <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 size-11" aria-label={t("searchClear")} onClick={clear}>
            <X className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
      <p role="status" className="text-center text-sm text-muted-foreground empty:hidden">
        {empty && t("noSettingsMatch")}
      </p>
    </div>
  );
}
