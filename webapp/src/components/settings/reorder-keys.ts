import type { KeyboardEvent } from "react";

/** Use the same device-local save path as a drag. The keyed row keeps focus. */
export function reorderWithKeys<T>(
  event: KeyboardEvent<HTMLButtonElement>,
  order: readonly T[],
  item: T,
  save: (next: T[]) => void,
) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  const from = order.indexOf(item);
  const to = from + (event.key === "ArrowUp" ? -1 : 1);
  if (from < 0 || to < 0 || to >= order.length) return;
  const next = [...order];
  [next[from], next[to]] = [next[to], next[from]];
  const handle = event.currentTarget;
  save(next);
  requestAnimationFrame(() => handle.scrollIntoView({ block: "nearest" }));
}
