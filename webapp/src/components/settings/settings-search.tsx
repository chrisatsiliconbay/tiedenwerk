"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { SettingsEntryContent } from "./settings-entry-content";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useBrowserValue } from "@/hooks/use-browser-value";
import {
  SETTINGS_ENTRIES,
  entryHref,
  isEntryVisible,
  type SettingsEntry,
  type VisibilityContext,
} from "@/lib/settings-search/registry";
import { searchSettings, toSearchable } from "@/lib/settings-search/search";

/** Kept per tab, so Back from a result comes back to the same results. */
const STORAGE_KEY = "tiedenwerk_settings_search";

function readStored(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function store(query: string) {
  try {
    if (query) sessionStorage.setItem(STORAGE_KEY, query);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode or blocked storage: the search still works, Back just forgets it */
  }
}

/**
 * The search box at the top of the settings index. While it holds a query the
 * menu (`children`) gives way to a ranked list of pages and sections; empty, it
 * shows the menu unchanged. Visibility is the menu's own rule, so a plugin that
 * is switched off is not found either.
 */
export function SettingsSearch({
  visibility,
  descriptionOverrides,
  children,
}: {
  visibility: VisibilityContext;
  /** Descriptions computed at runtime, by entry id (the device's own name). */
  descriptionOverrides?: Record<string, string>;
  children: ReactNode;
}) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  // The search kept from before Back, until something is typed. Empty in the
  // server's render and hydration: the server has no sessionStorage, and the
  // first client render has to match it.
  const stored = useBrowserValue(readStored, "");
  const [typed, setQuery] = useState<string | null>(null);
  const query = typed ?? stored;

  const update = (next: string) => {
    setQuery(next);
    store(next);
  };

  const { pluginEnabled } = visibility;
  const searchable = useMemo(
    () =>
      toSearchable(
        SETTINGS_ENTRIES.filter((e) => isEntryVisible(e, { pluginEnabled })),
        (key) => t(key),
        descriptionOverrides,
      ),
    [t, pluginEnabled, descriptionOverrides],
  );
  const results = useMemo(() => searchSettings(searchable, query), [searchable, query]);
  const byId = useMemo(() => new Map(searchable.map((s) => [s.entry.id, s])), [searchable]);

  /*
    A section of the page we are already on — the PIN, the join code — is a
    hash change, not a navigation: the router keeps the page, nothing
    remounts, and the anchor hook only hears about it through `hashchange`.
    The query is cleared too, so the menu and the section come back into view.
  */
  const openOnThisPage = (entry: SettingsEntry) => {
    update("");
    if (window.location.hash === `#${entry.anchor}`) {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    } else {
      window.location.hash = entry.anchor!;
    }
  };
  const isOnThisPage = (entry: SettingsEntry) => !!entry.anchor && entry.href === pathname;

  const open = (entry: SettingsEntry) => {
    if (isOnThisPage(entry)) openOnThisPage(entry);
    else router.push(entryHref(entry));
  };

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const clear = () => {
    update("");
    inputRef.current?.focus();
  };
  const active = query.trim().length > 0;

  return (
    <>
      <div className="relative mb-4">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => update(e.target.value)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "ArrowDown" && active && results.length) {
              e.preventDefault();
              listRef.current?.querySelector("a")?.focus();
            } else if (e.key === "Enter" && active && results[0]) {
              e.preventDefault();
              open(results[0]);
            } else if (e.key === "Escape" && query) {
              e.preventDefault();
              update("");
            }
          }}
          placeholder={t("settingsSearch.placeholder")}
          aria-label={t("settingsSearch.placeholder")}
          className="h-12 rounded-2xl border-border bg-card pl-12 pr-12 [&::-webkit-search-cancel-button]:hidden"
          data-testid="settings-search-input"
          autoComplete="off"
          enterKeyHint="go"
        />
        {query && (
          <button
            type="button"
            onClick={clear}
            aria-label={t("settingsSearch.clear")}
            className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {!active ? (
        children
      ) : results.length === 0 ? (
        <p className="mb-6 rounded-2xl border border-dashed p-5 text-sm text-muted-foreground [overflow-wrap:anywhere]" data-testid="settings-search-empty" role="status">
          {t("settingsSearch.noResults", { query: query.trim() })}
        </p>
      ) : (
        <ul
          ref={listRef}
          className="mb-6 grid grid-cols-1 gap-2"
          data-testid="settings-search-results"
          aria-label={t("settingsSearch.resultsLabel")}
        >
          {results.map((entry, index) => {
            const item = byId.get(entry.id)!;
            const sameRoute = isOnThisPage(entry);
            return (
              <li key={entry.id}>
                <Link
                  href={entryHref(entry)}
                  onKeyDown={(e) => {
                    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
                    const links = listRef.current?.querySelectorAll("a");
                    if (!links) return;
                    if (e.key === "Escape" || (e.key === "ArrowUp" && index === 0)) {
                      e.preventDefault();
                      inputRef.current?.focus();
                    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      links[index + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
                    }
                  }}
                  onClick={(e) => {
                    if (!sameRoute) return;
                    e.preventDefault();
                    openOnThisPage(entry);
                  }}
                  className="settings-entry"
                  data-testid="settings-search-result"
                >
                  <SettingsEntryContent
                    icon={entry.icon}
                    label={item.label}
                    section={item.sectionLabel ? t("settingsSearch.resultSection", { page: item.sectionLabel }) : undefined}
                    description={item.description}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
