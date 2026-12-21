import type { LeadScoreBreakdown } from "./leads.api";
import { getScoreTone } from "./score-range";

export type LeadScoreBreakdownItem = {
  label: string;
  value: number;
  max: number;
  hint: string;
};

export const LEAD_SCORE_BREAKDOWN_CONFIG = [
  {
    key: "projectSize",
    label: "Project Size",
    max: 25,
    hint: "Building scope and fit for your target segment",
  },
  {
    key: "budgetSignals",
    label: "Budget Signals",
    max: 25,
    hint: "Budget confidence based on conversations",
  },
  {
    key: "timeline",
    label: "Timeline",
    max: 20,
    hint: "Urgency and readiness to move forward",
  },
  {
    key: "decisionMaker",
    label: "Decision Maker",
    max: 15,
    hint: "Access to final buyer or key stakeholder",
  },
  {
    key: "projectClarity",
    label: "Project Clarity",
    max: 15,
    hint: "How specific the project details are",
  },
] as const;

export const buildLeadScoreBreakdown = (
  scoreBreakdown?: LeadScoreBreakdown,
): LeadScoreBreakdownItem[] =>
  LEAD_SCORE_BREAKDOWN_CONFIG.map((item) => ({
    label: item.label,
    value: scoreBreakdown?.[item.key]?.points ?? 0,
    max: item.max,
    hint: scoreBreakdown?.[item.key]?.reason ?? item.hint,
  }));

export const getLeadScoreFillColorClass = (score: number) => getScoreTone(score).bar;

export const getLeadScoreTextColorClass = (score: number) => getScoreTone(score).text;

export const getLeadScoreTag = (score: number) => {
  if (score < 30) return "COLD";
  if (score < 50) return "GOOD";
  if (score < 80) return "WARM";
  return "HOT";
};
