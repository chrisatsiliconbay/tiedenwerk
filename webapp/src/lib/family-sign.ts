/**
 * Gravitt family fork: how the family's name reads on Home. A name that is
 * just a surname ("Gravitt") becomes "The Gravitt Family" on an English
 * board; anything else ("Gravitt Family", "Team Gravitt") is shown as typed
 * in Settings.
 */
export function familySignName(name: string | null | undefined, locale: string): string {
  const typed = (name ?? "").trim().replace(/\s+/g, " ");
  if (!typed) return "";
  const surname = !typed.includes(" ") && !/^famil/i.test(typed);
  return surname && locale.split("-")[0] === "en" ? `The ${typed} Family` : typed;
}
