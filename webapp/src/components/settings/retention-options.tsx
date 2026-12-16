import { Button } from "@/components/ui/button";

interface RetentionOptionsProps {
  labelledBy: string;
  options: readonly number[];
  label: (days: number) => string;
  selected: number;
  onSelect: (days: number) => void;
  pending: boolean;
}

export function RetentionOptions({
  labelledBy, options, label, selected, onSelect, pending,
}: RetentionOptionsProps) {
  return (
    <div role="group" aria-labelledby={labelledBy} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {options.map(days => (
        <Button
          key={days}
          variant={selected === days ? "default" : "outline"}
          className="h-auto min-h-11 whitespace-normal rounded-xl px-2 py-2"
          aria-pressed={selected === days}
          disabled={pending}
          onClick={() => onSelect(days)}
        >
          {label(days)}
        </Button>
      ))}
    </div>
  );
}
