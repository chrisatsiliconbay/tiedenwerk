import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface SettingsEntryContentProps {
  icon: LucideIcon;
  label: string;
  section?: string;
  description?: ReactNode;
  statusDot?: ReactNode;
}

/** Keep the navigation cue even when the second line reports connection status. */
export function SettingsEntryContent({
  icon: Icon, label, section, description, statusDot,
}: SettingsEntryContentProps) {
  return (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <p className="text-base font-semibold leading-snug">{label}</p>
        {section && <p className="text-xs font-medium text-primary">{section}</p>}
        {description && (
          <p className="mt-0.5 flex items-center gap-2 text-sm leading-snug text-muted-foreground">
            {statusDot}
            <span className="min-w-0">{description}</span>
          </p>
        )}
      </div>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
    </>
  );
}
