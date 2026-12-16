import type { ReactNode } from "react";
import { Loader2, Plus, type LucideIcon } from "lucide-react";
import { TYPE } from "@/components/type-scale";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    variant?: "default" | "outline" | "link";
    disabled?: boolean;
    loading?: boolean;
  };
  children?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  children,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center min-w-0 gap-3 rounded-2xl border border-border/70 bg-card/70 px-4 py-8 text-center [overflow-wrap:anywhere] sm:px-6 sm:py-12",
        className
      )}
    >
      <span className="rounded-2xl bg-month-primary/10 p-3 text-primary ring-1 ring-inset ring-month-primary/10">
        <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="max-w-full space-y-1.5">
        <p className={cn(TYPE.section, "text-balance")}>{title}</p>
        {description && (
          <p className={cn(TYPE.meta, "mx-auto max-w-[42ch] text-pretty leading-relaxed")}>{description}</p>
        )}
      </div>
      {action && (
        <Button
          variant={action.variant || "link"}
          onClick={action.onClick}
          disabled={action.disabled || action.loading}
          aria-busy={action.loading || undefined}
          className="mt-1 h-auto min-h-11 max-w-full whitespace-normal"
        >
          {action.loading ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            action.variant === "default" && (
              <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
            )
          )}
          <span className="min-w-0">{action.label}</span>
        </Button>
      )}
      {children}
    </div>
  );
}
