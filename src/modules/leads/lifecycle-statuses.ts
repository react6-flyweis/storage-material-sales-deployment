export const LEAD_LIFECYCLE_STATUSES = [
  { value: "initial_contact", label: "Initial contact" },
  { value: "requirements_gathered", label: "Requirements gathered" },
  { value: "proposal_sent", label: "Proposal sent" },
  { value: "negotiation", label: "Negotiation" },
  { value: "deal_closed", label: "Deal closed" },
  { value: "payment_done", label: "Payment done" },
  { value: "converted_to_po", label: "Converted to PO" },
  { value: "sent_to_admin", label: "Sent to admin" },
  {
    value: "released_to_plant", label: "Released to plant"
  }

] as const;

export type LeadLifecycleStatusValue =
  (typeof LEAD_LIFECYCLE_STATUSES)[number]["value"];

export type LeadLifecycleStep = {
  id: number;
  label: string;
  value: LeadLifecycleStatusValue;
  labelSub?: string;
  current?: boolean;
  date?: string;
};

const POST_SALES_STAGES = new Set([
  "drawings_received",
  "bom_received",
  "bom_review",
  "material_check",
  "production_planning",
  "fabrication_started",
  "quality_inspection",
  "packing_bundling",
  "shipper_prepared",
  "ready_for_delivery",
  "dispatched",
  "delivered",
]);

export const LEAD_LIFECYCLE_TOTAL_STEPS = LEAD_LIFECYCLE_STATUSES.length;

export const LEAD_LIFECYCLE_STEPS: LeadLifecycleStep[] =
  LEAD_LIFECYCLE_STATUSES.map((status, index) => ({
    id: index + 1,
    label: status.label.replace(/ /g, "\n"),
    value: status.value,
  }));

export const getLeadLifecycleStepId = (status?: string | null) => {
  if (!status) return 1;

  const normalized = status.toLowerCase().trim();
  const index = LEAD_LIFECYCLE_STATUSES.findIndex(
    (item) => item.value === normalized,
  );

  if (index >= 0) return index + 1;

  if (POST_SALES_STAGES.has(normalized)) return LEAD_LIFECYCLE_TOTAL_STEPS;

  if (normalized.includes("released_to_plant")) return 9;
  if (normalized.includes("sent_to_admin")) return 8;
  if (normalized.includes("converted_to_po")) return 7;
  if (normalized.includes("payment")) return 6;
  if (normalized.includes("closed")) return 5;
  if (normalized.includes("negotiation")) return 4;
  if (normalized.includes("proposal") || normalized.includes("quotation")) {
    return 3;
  }
  if (normalized.includes("requirements")) return 2;

  return 1;
};

export const getLeadLifecycleProgress = (status?: string | null) => {
  const currentStep = getLeadLifecycleStepId(status);
  const totalSteps = LEAD_LIFECYCLE_TOTAL_STEPS;
  const currentStepObj =
    LEAD_LIFECYCLE_STEPS[currentStep - 1] ?? LEAD_LIFECYCLE_STEPS[0];
  const nextStepObj = LEAD_LIFECYCLE_STEPS[currentStep] ?? null;

  return {
    currentStep,
    totalSteps,
    currentStepLabel: getLeadLifecycleStatusLabel(currentStepObj.value),
    nextStepLabel: nextStepObj
      ? getLeadLifecycleStatusLabel(nextStepObj.value)
      : "No further steps",
    steps: LEAD_LIFECYCLE_STEPS,
  };
};

export const getLeadLifecycleStatusLabel = (status?: string | null) => {
  if (!status) return "—";

  const matched = LEAD_LIFECYCLE_STATUSES.find((item) => item.value === status);

  return matched?.label ?? status.replace(/_/g, " ");
};

export const getLeadLifecycleBadgeClassName = (status?: string | null) => {
  const normalized = status?.toLowerCase() ?? "";

  if (normalized === "deal_closed") {
    return "bg-[#DCFCE7] text-[#16A34A]";
  }

  if (normalized === "payment_done") {
    return "bg-[#D1FAE5] text-[#059669]";
  }

  if (normalized === "proposal_sent") {
    return "bg-[#FEF3C7] text-[#D97706]";
  }

  if (normalized === "negotiation") {
    return "bg-[#DBEAFE] text-[#2563EB]";
  }

  if (normalized === "converted_to_po") {
    return "bg-[#EDE9FE] text-[#7C3AED]";
  }

  if (normalized === "sent_to_admin") {
    return "bg-[#E2E8F0] text-[#475569]";
  }

  if (normalized === "requirements_gathered") {
    return "bg-[#E0F2FE] text-[#0284C7]";
  }

  return "bg-[#F1F5F9] text-[#475569]";
};

export const getLeadLifecycleBadgeDotClassName = (status?: string | null) => {
  const normalized = status?.toLowerCase() ?? "";

  if (normalized === "deal_closed") {
    return "bg-[#16A34A]";
  }

  if (normalized === "payment_done") {
    return "bg-[#059669]";
  }

  if (normalized === "proposal_sent") {
    return "bg-[#D97706]";
  }

  if (normalized === "negotiation") {
    return "bg-[#2563EB]";
  }

  if (normalized === "converted_to_po") {
    return "bg-[#7C3AED]";
  }

  if (normalized === "sent_to_admin") {
    return "bg-[#475569]";
  }

  if (normalized === "requirements_gathered") {
    return "bg-[#0284C7]";
  }

  return "bg-[#475569]";
};

export interface LeadLike {
  lifecycleStatus?: string | null;
}

/**
 * Filter/helper to check if a lead's lifecycle status is within a given range (inclusive).
 *
 * @param leadOrStatus - The lead object containing lifecycleStatus, or the lifecycle status string itself.
 * @param minStatus - Optional minimum lifecycle status value required.
 * @param maxStatus - Optional maximum lifecycle status value allowed.
 * @returns true if the status is within the specified range, false otherwise.
 */
export function isLeadInLifecycleRange(
  leadOrStatus: LeadLike | string | null | undefined,
  minStatus?: LeadLifecycleStatusValue | null,
  maxStatus?: LeadLifecycleStatusValue | null
): boolean {
  if (!leadOrStatus) return false;

  const status = typeof leadOrStatus === "string"
    ? leadOrStatus
    : leadOrStatus.lifecycleStatus || "initial_contact";

  const currentStep = getLeadLifecycleStepId(status);

  if (minStatus) {
    const minStep = getLeadLifecycleStepId(minStatus);
    if (currentStep < minStep) return false;
  }

  if (maxStatus) {
    const maxStep = getLeadLifecycleStepId(maxStatus);
    if (currentStep > maxStep) return false;
  }

  return true;
}

