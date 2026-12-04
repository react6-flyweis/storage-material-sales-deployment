import { cn } from "@/lib/utils";
import { getScoreTone } from "@/modules/leads/score-range";

// Shared lead score colour scale (same as the admin panel).
const getScoreColorClass = (score: number) => getScoreTone(score).bar;
const getScoreTextColorClass = (score: number) => getScoreTone(score).text;

export default function ScoreBar({ score }: { score: number }) {
  const value = Math.max(0, Math.min(100, score));
  return (
    <div className="relative h-4 w-32 rounded-full bg-gray-200 overflow-hidden flex items-center">
      <div
        className={cn("absolute left-0 top-0 h-full rounded-full", getScoreColorClass(value))}
        style={{ width: `${value}%` }}
      />
      <span
        className={cn("absolute right-3 text-[11px] font-bold", getScoreTextColorClass(value))}
      >
        {value}
      </span>
    </div>
  );
}
