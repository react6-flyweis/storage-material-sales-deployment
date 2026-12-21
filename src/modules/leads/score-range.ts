// Lead list score range filter. Matches the backend's `scoreRange` /
// `scoreMin` / `scoreMax` query params; bounds are inclusive.

export const SCORE_RANGE_PRESETS = [
  { id: "0_30", label: "0-30", min: 0, max: 30 },
  { id: "30_50", label: "30-50", min: 30, max: 50 },
  { id: "50_80", label: "50-80", min: 50, max: 80 },
  { id: "80_100", label: "80-100", min: 80, max: 100 },
] as const;

export type ScoreRangePresetId = (typeof SCORE_RANGE_PRESETS)[number]["id"];

export type ScoreRange =
  | { mode: "preset"; id: ScoreRangePresetId }
  | { mode: "custom"; min: number; max: number };

export type ScoreRangeParams = {
  scoreRange?: ScoreRangePresetId | "custom";
  scoreMin?: number;
  scoreMax?: number;
};

/** `data.listFilters` on the lead list response. */
export type LeadListFilters = {
  scoreRangePresets?: { id: string; label: string; min: number; max: number }[];
  scoreRangeApplied?: {
    mode: "preset" | "custom";
    scoreRange?: string;
    label: string;
    scoreMin: number;
    scoreMax: number;
  } | null;
};

export const SCORE_MIN = 0;
export const SCORE_MAX = 100;

export function scoreRangeToParams(range: ScoreRange | null): ScoreRangeParams {
  if (!range) return {};
  if (range.mode === "preset") return { scoreRange: range.id };
  return { scoreRange: "custom", scoreMin: range.min, scoreMax: range.max };
}

export function scoreRangeLabel(range: ScoreRange | null): string {
  if (!range) return "All scores";
  if (range.mode === "preset") {
    const preset = SCORE_RANGE_PRESETS.find((p) => p.id === range.id);
    return `Score ${preset?.label ?? range.id}`;
  }
  return `Score ${range.min}-${range.max}`;
}

/** Returns an error message, or null when the custom bounds are valid. */
export function validateCustomScoreRange(minText: string, maxText: string): string | null {
  if (minText.trim() === "" || maxText.trim() === "") return "Enter both a minimum and a maximum.";
  const min = Number(minText);
  const max = Number(maxText);
  if (!Number.isInteger(min) || !Number.isInteger(max)) return "Scores must be whole numbers.";
  if (min < SCORE_MIN || max > SCORE_MAX || max < SCORE_MIN || min > SCORE_MAX) {
    return `Scores must be between ${SCORE_MIN} and ${SCORE_MAX}.`;
  }
  if (min > max) return "Minimum can't be greater than maximum.";
  return null;
}

/**
 * One colour scale for lead scores everywhere (list bar, detail dialog, score
 * filter): red → blue → amber → green, low to high. Bands match the presets.
 */
export type ScoreTone = { bar: string; text: string; soft: string };

export function getScoreTone(score: number): ScoreTone {
  if (score < 30) return { bar: "bg-red-500", text: "text-red-600", soft: "bg-red-50 text-red-700" };
  if (score < 50) return { bar: "bg-blue-500", text: "text-blue-600", soft: "bg-blue-50 text-blue-700" };
  if (score < 80) return { bar: "bg-amber-500", text: "text-amber-600", soft: "bg-amber-50 text-amber-700" };
  return { bar: "bg-green-500", text: "text-green-600", soft: "bg-green-50 text-green-700" };
}
