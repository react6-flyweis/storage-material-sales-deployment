import { cn } from "@/lib/utils";

// Same thresholds and colours as the admin panel's lead list score bar.
const getScoreColorClass = (score: number) => {
  if (score < 30) return "bg-blue-500";
  if (score < 50) return "bg-green-500";
  if (score < 80) return "bg-amber-500";
  return "bg-red-500";
};

const getScoreTextColorClass = (score: number) => {
  if (score < 30) return "text-blue-600";
  if (score < 50) return "text-green-600";
  if (score < 80) return "text-amber-600";
  return "text-red-600";
};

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
