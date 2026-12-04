import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  SCORE_MAX,
  SCORE_MIN,
  SCORE_RANGE_PRESETS,
  validateCustomScoreRange,
  type ScoreRange,
  type ScoreRangePresetId,
} from "@/modules/leads/score-range";

// Same palette as the score progress bar in the leads table.
const PRESET_TONES: Record<ScoreRangePresetId, { idle: string; active: string }> = {
  "0_30": {
    idle: "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100",
    active: "border-blue-500 bg-blue-500 text-white",
  },
  "30_50": {
    idle: "border-green-200 bg-green-50 text-green-700 hover:bg-green-100",
    active: "border-green-500 bg-green-500 text-white",
  },
  "50_80": {
    idle: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
    active: "border-amber-500 bg-amber-500 text-white",
  },
  "80_100": {
    idle: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
    active: "border-red-500 bg-red-500 text-white",
  },
};

const NEUTRAL_TONE = {
  idle: "border-border bg-white text-foreground hover:bg-muted",
  active: "border-primary bg-primary text-primary-foreground",
};

const chipClass = (active: boolean, tone: { idle: string; active: string }) =>
  cn(
    "h-8 rounded-full border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    active ? tone.active : tone.idle,
  );

type ScoreRangeFilterProps = {
  value: ScoreRange | null;
  onChange: (value: ScoreRange | null) => void;
  className?: string;
};

/**
 * Inline score chips for quick filtering. Clicking the active chip clears it;
 * "Custom" opens a small popover for min/max.
 */
export default function ScoreRangeFilter({ value, onChange, className }: ScoreRangeFilterProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [minText, setMinText] = useState("");
  const [maxText, setMaxText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isCustom = value?.mode === "custom";

  const handleCustomOpenChange = (next: boolean) => {
    if (next) {
      // Start from the applied custom range each time the popover opens.
      setMinText(isCustom ? String(value.min) : "");
      setMaxText(isCustom ? String(value.max) : "");
      setError(null);
    }
    setCustomOpen(next);
  };

  const applyCustom = () => {
    const message = validateCustomScoreRange(minText, maxText);
    setError(message);
    if (message) return;
    onChange({ mode: "custom", min: Number(minText), max: Number(maxText) });
    setCustomOpen(false);
  };

  return (
    <div
      role="group"
      aria-label="Filter by lead score"
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      <span className="text-sm text-muted-foreground">Score</span>

      {SCORE_RANGE_PRESETS.map((preset) => {
        const active = value?.mode === "preset" && value.id === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? null : { mode: "preset", id: preset.id })}
            className={chipClass(active, PRESET_TONES[preset.id])}
          >
            {preset.label}
          </button>
        );
      })}

      <Popover open={customOpen} onOpenChange={handleCustomOpenChange}>
        <PopoverTrigger asChild>
          <button type="button" aria-pressed={isCustom} className={chipClass(isCustom, NEUTRAL_TONE)}>
            {isCustom ? `Custom ${value.min}-${value.max}` : "Custom"}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              applyCustom();
            }}
          >
            <p className="text-sm font-medium">Custom score range</p>
            <div className="flex items-end gap-2">
              <div className="flex-1 space-y-1">
                <Label htmlFor="score-min" className="text-xs">
                  Min
                </Label>
                <Input
                  id="score-min"
                  type="number"
                  inputMode="numeric"
                  min={SCORE_MIN}
                  max={SCORE_MAX}
                  step={1}
                  value={minText}
                  onChange={(e) => setMinText(e.target.value)}
                  aria-invalid={!!error}
                  autoFocus
                />
              </div>
              <span className="pb-2 text-muted-foreground">–</span>
              <div className="flex-1 space-y-1">
                <Label htmlFor="score-max" className="text-xs">
                  Max
                </Label>
                <Input
                  id="score-max"
                  type="number"
                  inputMode="numeric"
                  min={SCORE_MIN}
                  max={SCORE_MAX}
                  step={1}
                  value={maxText}
                  onChange={(e) => setMaxText(e.target.value)}
                  aria-invalid={!!error}
                />
              </div>
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <div className="flex gap-2">
              {isCustom && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    onChange(null);
                    setCustomOpen(false);
                  }}
                >
                  Clear
                </Button>
              )}
              <Button type="submit" size="sm" className="flex-1">
                Apply
              </Button>
            </div>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}
