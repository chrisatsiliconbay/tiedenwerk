"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { personText, personTint } from "@/lib/person-color";

/**
 * The children as colour chips (the people's colours, as on the calendar),
 * one chosen. With more than fit, the row scrolls inside itself and fades at the
 * edge it continues past, so "Jo|" reads as "more this way".
 */
export function ChildChips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: string; name: string; color: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);
  // The chosen child in view: ?child= may pick one past the edge of a phone.
  useEffect(() => {
    row.current?.querySelector<HTMLElement>("[data-state=on]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [value]);
  useEffect(() => {
    measure();
    const el = row.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);
  const fade =
    more.left && more.right
      ? "[mask-image:linear-gradient(to_right,transparent,black_2rem,black_calc(100%-2rem),transparent)]"
      : more.right
        ? "[mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)]"
        : more.left
          ? "[mask-image:linear-gradient(to_right,transparent,black_2.5rem)]"
          : "";
  return (
    <div ref={row} onScroll={measure} className={`-mx-1 max-w-full overflow-x-auto px-1 py-0.5 [scrollbar-width:none] ${fade}`} data-testid="child-chooser">
      {/* Radix's single toggle group, as before: radios with roving focus and
          arrow keys; only the look changed, to the people's colour chips. */}
      <SegmentedControl
        value={value}
        onValueChange={(v) => v && onChange(v)} // a second tap on the chosen chip sends "": keep it
        aria-label={label}
        className="h-auto justify-start gap-2 bg-transparent p-0"
      >
        {options.map((person) => {
          const on = person.id === value;
          return (
            <SegmentedControlItem
              key={person.id}
              value={person.id}
              className="min-h-11 shrink-0 gap-2 rounded-full bg-muted px-4 text-sm font-semibold text-muted-foreground data-[state=on]:bg-transparent data-[state=on]:shadow-none"
              style={on ? { backgroundColor: personTint(person.color), color: personText(person.color) } : undefined}
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: on ? person.color : "hsl(var(--muted-foreground) / 0.5)" }}
                aria-hidden="true"
              />
              <span className="max-w-[50vw] truncate">{person.name}</span>
            </SegmentedControlItem>
          );
        })}
      </SegmentedControl>
    </div>
  );
}
