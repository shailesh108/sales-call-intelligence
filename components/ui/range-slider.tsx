"use client";

import { Slider } from "@base-ui/react/slider";
import { cn } from "@/lib/utils";

export function RangeSlider({
  min,
  max,
  step = 1,
  value,
  onValueChange,
  label,
  formatValue = (n) => String(n),
  className,
  disabled,
}: {
  min: number;
  max: number;
  step?: number;
  value: readonly [number, number];
  onValueChange: (next: [number, number]) => void;
  label?: string;
  formatValue?: (n: number) => string;
  className?: string;
  disabled?: boolean;
}) {
  /* Thin track keeps dark fill readable; thumbs use foreground (dark in light theme). */
  const thumbClass =
    "box-border !h-2.5 !w-2.5 !min-h-0 !min-w-0 shrink-0 cursor-grab rounded-full border-2 border-background bg-foreground shadow outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div
      className={cn(
        "space-y-1",
        /* Default: compact width for filter bars (~9.5rem ≈ 152px). Team passes max-w-none w-full. */
        "w-full max-w-[9.5rem]",
        className
      )}
    >
      {label ? (
        <div className="flex flex-col gap-0.5 text-xs">
          <span className="font-medium leading-tight text-foreground">{label}</span>
          <span className="tabular-nums text-muted-foreground">
            {formatValue(value[0])} – {formatValue(value[1])}
          </span>
        </div>
      ) : null}
      <Slider.Root
        min={min}
        max={max}
        step={step}
        value={value}
        onValueChange={(v) => {
          if (Array.isArray(v) && v.length === 2) {
            onValueChange([v[0], v[1]]);
          }
        }}
        disabled={disabled}
        className="touch-none select-none"
      >
        <Slider.Control className="flex w-full items-center py-0.5">
          <Slider.Track className="relative h-[3px] w-full rounded-full bg-muted">
            <Slider.Indicator className="h-full rounded-full bg-foreground/75" />
            <Slider.Thumb index={0} className={thumbClass} aria-label="Range minimum" />
            <Slider.Thumb index={1} className={thumbClass} aria-label="Range maximum" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
    </div>
  );
}
