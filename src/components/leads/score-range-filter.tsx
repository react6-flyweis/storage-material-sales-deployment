import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  SCORE_MAX,
  SCORE_MIN,
  SCORE_RANGE_PRESETS,
  getScoreTone,
  validateCustomScoreRange,
  type ScoreRange,
  type ScoreRangePresetId,
} from "@/modules/leads/score-range";

const ALL = "all";
const CUSTOM = "custom";
// Shown as the selected item while a custom range is applied, so that picking
// "Custom range…" again still fires onValueChange and reopens the editor.
const CUSTOM_APPLIED = "custom-applied";

type ScoreRangeFilterProps = {
  value: ScoreRange | null;
  onChange: (value: ScoreRange | null) => void;
  triggerClassName?: string;
};

export default function ScoreRangeFilter({
  value,
  onChange,
  triggerClassName,
}: ScoreRangeFilterProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [minText, setMinText] = useState("");
  const [maxText, setMaxText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isCustom = value?.mode === "custom";
  const selectValue = !value ? ALL : value.mode === "preset" ? value.id : CUSTOM_APPLIED;

  const openCustomEditor = () => {
    setMinText(isCustom ? String(value.min) : "");
    setMaxText(isCustom ? String(value.max) : "");
    setError(null);
    // Let the select menu finish closing before the popover takes focus.
    setTimeout(() => setCustomOpen(true), 0);
  };

  const handleValueChange = (next: string) => {
    if (next === CUSTOM) return openCustomEditor();
    if (next === CUSTOM_APPLIED) return;
    if (next === ALL) return onChange(null);
    onChange({ mode: "preset", id: next as ScoreRangePresetId });
  };

  const applyCustom = () => {
    const message = validateCustomScoreRange(minText, maxText);
    setError(message);
    if (message) return;
    onChange({ mode: "custom", min: Number(minText), max: Number(maxText) });
    setCustomOpen(false);
  };

  return (
    <Popover open={customOpen} onOpenChange={setCustomOpen}>
      <Select value={selectValue} onValueChange={handleValueChange}>
        <PopoverAnchor asChild>
          <SelectTrigger className={triggerClassName}>
            <SelectValue placeholder="All Scores" />
          </SelectTrigger>
        </PopoverAnchor>
        <SelectContent>
          <SelectItem value={ALL}>All Scores</SelectItem>
          {SCORE_RANGE_PRESETS.map((preset) => (
            <SelectItem key={preset.id} value={preset.id}>
              <span className={cn("size-2 rounded-full", getScoreTone(preset.min).bar)} />
              Score {preset.label}
            </SelectItem>
          ))}
          <SelectSeparator />
          {isCustom && (
            <SelectItem value={CUSTOM_APPLIED}>
              Score {value.min}-{value.max}
            </SelectItem>
          )}
          <SelectItem value={CUSTOM}>{isCustom ? "Edit custom range…" : "Custom range…"}</SelectItem>
        </SelectContent>
      </Select>

      <PopoverContent
        align="start"
        className="w-64"
        onFocusOutside={(e) => e.preventDefault()}
      >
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
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setCustomOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" className="flex-1">
              Apply
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
