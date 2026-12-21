import { useState } from "react";
import { Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  SCORE_RANGE_PRESETS,
  getScoreTone,
  type ScoreRangePresetId,
} from "@/modules/leads/score-range";

const GUIDE: Record<ScoreRangePresetId, { title: string; description: string }> = {
  "0_30": {
    title: "Cold Leads – Low Priority",
    description:
      "Customers are in the initial inquiry stage with limited project details, an unclear budget and no confirmed timeline.",
  },
  "30_50": {
    title: "Cold Leads – Developing Interest",
    description:
      "Customers have shared basic project requirements but their budget, timeline or decision-maker details are not yet confirmed.",
  },
  "50_80": {
    title: "Warm Leads – High Potential",
    description:
      "Customers have provided most project requirements, with a budget and expected timeline. Some details may still be pending.",
  },
  "80_100": {
    title: "Hot Leads – Highest Priority",
    description:
      "Customers generally have clear project requirements, a budget, a near-term timeline and a confirmed decision-maker.",
  },
};

/** Info button that explains what each lead score range means. */
export default function ScoreGuideButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className={cn("border-input bg-white text-muted-foreground", className)}
          aria-label="Lead scoring guide"
        >
          <Info />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="relative w-[36rem] max-w-[calc(100vw-2rem)] gap-0 p-5"
      >
        <Button
          variant="ghost"
          size="icon-xs"
          className="absolute right-3 top-3 text-muted-foreground"
          aria-label="Close"
          onClick={() => setOpen(false)}
        >
          <X />
        </Button>
        <h3 className="pr-8 text-base font-semibold leading-tight">Lead Scoring Guide</h3>
        <p className="text-sm text-muted-foreground">
          Lead scores are calculated based on project size, budget, timeline, decision-maker
          availability and requirement clarity.
        </p>
        <ul className="mt-3 space-y-2.5">
          {SCORE_RANGE_PRESETS.map((preset) => (
            <li key={preset.id} className="flex gap-3">
              <span
                className={cn(
                  "h-fit w-16 shrink-0 rounded-md py-1 text-center text-xs font-semibold",
                  getScoreTone(preset.min).soft,
                )}
              >
                {preset.label}
              </span>
              <div>
                <p className="text-sm font-medium">{GUIDE[preset.id].title}</p>
                <p className="text-sm text-muted-foreground">{GUIDE[preset.id].description}</p>
              </div>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
