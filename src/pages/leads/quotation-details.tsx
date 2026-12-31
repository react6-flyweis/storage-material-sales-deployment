import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router";
import {
  ArrowLeft,
  FileCheck,
  Send,
  Loader2,
  ExternalLink,
  AlertCircle,
  FileEdit,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useQuotationQuery,
  useSubmitQuotationForApprovalMutation,
  useUpdateQuotationBrandMutation,
} from "@/modules/quotations/quotations.hooks";
import { useLeadDetailQuery } from "@/modules/leads/leads.hooks";
import { SubmitApprovalModal } from "@/modules/quotation-generator/components/submit-approval-modal";
import { SendQuotationModal } from "@/modules/quotation-generator/components/send-quotation-modal";
import { QuotationApprovalBanner } from "@/modules/quotation-generator/components/quotation-approval-banner";
import { ServerDocumentPreview } from "@/modules/quotation-generator/components/server-document-preview";
import { useLoadEstimateToEditor } from "@/modules/quotation-generator/hooks/use-load-estimate-to-editor";
import { apiClient } from "@/modules/auth/auth.api";
import type {
  WorkflowStatus,
  ApprovalStatus,
  QuotationApprovalInfo,
  QuotationApprovalHistoryItem,
  QuotationItem,
} from "@/modules/quotations/quotations.api";
import {
  resolveQuotationLifecycle,
  QuotationWorkflowBadge,
} from "@/modules/quotations/quotations.api";
import { QuotationApprovalTimeline } from "@/modules/quotation-generator/components/quotation-approval-timeline";

export default function QuotationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);

  // HTML Preview State
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const { loadAndEdit, isLoading: isEditingEstimate } =
    useLoadEstimateToEditor();

  const submitApprovalMutation = useSubmitQuotationForApprovalMutation();
  const updateBrandMutation = useUpdateQuotationBrandMutation();

  // Fetch quotation details with includeEstimate=true and includeDocuments=true
  const {
    data: quotationResponse,
    isLoading,
    isError,
    refetch,
  } = useQuotationQuery(id, {
    includeEstimate: true,
    includeDocuments: true,
  });

  const quotation =
    (quotationResponse?.data as { quotation?: QuotationItem })?.quotation ||
    (quotationResponse?.data as QuotationItem);
  const estimate = quotation?.sourceEstimate || quotation?.estimate;

  const leadIdStr =
    typeof quotation?.leadId === "object"
      ? quotation?.leadId?._id
      : quotation?.leadId;
  const { data: leadDetailData } = useLeadDetailQuery(
    leadIdStr || "",
    Boolean(leadIdStr),
  );

  const quoteNumber =
    quotation?.quoteNumber || estimate?.quoteNumber || "QUO-DRAFT";
  const lifecycle = useMemo(
    () => resolveQuotationLifecycle(quotation),
    [quotation],
  );
  const workflowStatus: WorkflowStatus = lifecycle.lifecycleStatus;
  const versionNumber =
    quotation?.versionNumber || estimate?.versionNumber || 1;

  const approvalInfo: QuotationApprovalInfo = useMemo(() => {
    if (quotation?.approval) {
      return quotation.approval;
    }
    return {
      status: (quotation?.approvalStatus || "not_submitted") as ApprovalStatus,
      rejectionReason: (quotation as { rejectionReason?: string })
        ?.rejectionReason,
      approvalMessage: (quotation as { approvalMessage?: string })
        ?.approvalMessage,
      approvalNote: (quotation as { approvalNote?: string })?.approvalNote,
      approvedVersionNumber: (quotation as { approvedVersionNumber?: number })
        ?.approvedVersionNumber,
    };
  }, [quotation]);

  const timelineHistory = useMemo(() => {
    const rawHistory = approvalInfo?.history || quotation?.approval?.history;
    if (rawHistory && rawHistory.length > 0) {
      return rawHistory;
    }

    // Synthesize fallback events if quotation has approval info but no history array
    const fallback: QuotationApprovalHistoryItem[] = [];
    if (approvalInfo?.submittedAt) {
      fallback.push({
        status: "pending_approval",
        at: approvalInfo.submittedAt,
        by: approvalInfo.submittedBy,
        versionNumber: versionNumber,
      });
    }
    if (approvalInfo?.reviewedAt) {
      fallback.push({
        status: approvalInfo.status,
        at: approvalInfo.reviewedAt,
        by: approvalInfo.reviewedBy,
        note:
          approvalInfo.rejectionReason ||
          approvalInfo.approvalMessage ||
          approvalInfo.approvalNote ||
          approvalInfo.note ||
          (quotation as { approvalMessage?: string })?.approvalMessage ||
          (quotation as { approvalNote?: string })?.approvalNote ||
          undefined,
        versionNumber: approvalInfo.approvedVersionNumber || versionNumber,
      });
    }
    if (workflowStatus === "sent") {
      fallback.push({
        status: quotation?.sendMethod === "manual" ? "marked_sent" : "sent",
        at: quotation?.sentAt || quotation?.updatedAt || null,
        by: quotation?.createdBy || null,
        note: quotation?.sentMessage || undefined,
        versionNumber: approvalInfo?.approvedVersionNumber || versionNumber,
      });
    }
    if (lifecycle.isCustomerRejected) {
      fallback.push({
        status: "customer_rejected",
        at: lifecycle.customerDecisionAt || quotation?.updatedAt || null,
        by: quotation?.customerName || "Customer",
        note: lifecycle.clientNotes || undefined,
        versionNumber,
      });
    }
    if (lifecycle.isCustomerAccepted) {
      fallback.push({
        status: "customer_accepted",
        at: lifecycle.customerDecisionAt || quotation?.updatedAt || null,
        by: quotation?.customerName || "Customer",
        note: lifecycle.clientNotes || undefined,
        versionNumber,
      });
    }
    return fallback.length > 0 ? fallback : undefined;
  }, [approvalInfo, quotation, workflowStatus, versionNumber, lifecycle]);

  const effectiveApprovalInfo = useMemo(() => {
    return {
      ...approvalInfo,
      history: timelineHistory || approvalInfo?.history,
    };
  }, [approvalInfo, timelineHistory]);

  const isCustomerRejected = workflowStatus === "client_rejected";
  const isAdminRejected = workflowStatus === "admin_rejected";
  const isRejected = isCustomerRejected || isAdminRejected;

  const currentBrand: "SBD" | "SM" =
    quotation?.companyBrand === "SM" ? "SM" : "SBD";
  const isAccepted =
    workflowStatus === "accepted" || lifecycle.isCustomerAccepted;

  const handleBrandChange = async (nextBrand: "SBD" | "SM") => {
    const targetId = quotation?._id || id;
    if (
      !targetId ||
      currentBrand === nextBrand ||
      isAccepted ||
      updateBrandMutation.isPending
    ) {
      return;
    }

    try {
      const res = await updateBrandMutation.mutateAsync({
        quotationId: targetId,
        companyBrand: nextBrand,
      });
      toast.success(
        res?.message ||
          `Switched quotation to ${
            nextBrand === "SM" ? "Storage Materials" : "Steel Building Depot"
          }`,
      );
      await refetch();
      await loadHtmlPreview();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update company brand"));
    }
  };

  // Submit for Approval is strictly available when quotation is in draft
  const canSubmit = workflowStatus === "draft";

  const customerName =
    quotation?.companyName ||
    (typeof quotation?.customerId === "object"
      ? quotation?.customerId?.firstName
      : null) ||
    (typeof quotation?.leadId === "object"
      ? quotation?.leadId?.projectName
      : null) ||
    estimate?.leadCompanyName ||
    "Valued Customer";

  const customerEmail =
    quotation?.sentTo ||
    quotation?.customerEmail ||
    quotation?.defaultToEmail ||
    (typeof quotation?.customerId === "object"
      ? quotation?.customerId?.email
      : undefined) ||
    leadDetailData?.data?.customer?.email ||
    (typeof quotation?.createdBy === "object"
      ? quotation?.createdBy?.email
      : null) ||
    estimate?.customerEmail ||
    "";

  const rawEstimateId =
    quotation?.sourceEstimateId ||
    estimate?._id ||
    quotation?.documentMeta?.sourceEstimateId;
  const sourceEstimateId =
    typeof rawEstimateId === "object" && rawEstimateId !== null
      ? (rawEstimateId as { _id?: string })._id
      : (rawEstimateId as string | undefined);

  const rawCustomQuoteId =
    quotation?.sourceCustomQuoteId ||
    quotation?.documentMeta?.sourceCustomQuoteId;
  const sourceCustomQuoteId =
    typeof rawCustomQuoteId === "object" && rawCustomQuoteId !== null
      ? (rawCustomQuoteId as { _id?: string })._id
      : (rawCustomQuoteId as string | undefined);

  const isStorage =
    estimate?.jobType?.toUpperCase() === "STORAGE" ||
    Boolean(estimate?.storageData) ||
    quotation?.buildingType?.toLowerCase().includes("storage");

  const isCustom =
    Boolean(sourceCustomQuoteId) ||
    estimate?.jobType?.toUpperCase() === "CUSTOM" ||
    quotation?.buildingType?.toLowerCase().includes("custom");

  // Effective quotation ID
  const effectiveQuotationId = quotation?._id || id;

  // Direct routes:
  // 1) HTML Preview: GET /api/quotations/:quotationId/pdf?format=html
  const htmlPreviewUrl = effectiveQuotationId
    ? `/api/quotations/${encodeURIComponent(effectiveQuotationId)}/pdf?format=html`
    : null;

  // 2) PDF Download: GET /api/quotations/:quotationId/pdf?format=pdf (default is pdf)
  const pdfDownloadUrl = effectiveQuotationId
    ? `/api/quotations/${encodeURIComponent(effectiveQuotationId)}/pdf?format=pdf`
    : null;

  // Fetch HTML preview
  const loadHtmlPreview = useCallback(async () => {
    if (!htmlPreviewUrl) return;
    setIsPreviewLoading(true);
    setPreviewError(null);
    try {
      const response = await apiClient.get<string>(htmlPreviewUrl, {
        headers: { Accept: "text/html" },
        responseType: "text",
      });

      if (typeof response.data === "string") {
        setPreviewHtml(response.data);
      } else {
        setPreviewHtml(String(response.data || ""));
      }
    } catch (err: unknown) {
      console.error("Failed to load quotation HTML preview:", err);
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to load quotation preview.";
      setPreviewError(msg);
    } finally {
      setIsPreviewLoading(false);
    }
  }, [htmlPreviewUrl]);

  useEffect(() => {
    if (htmlPreviewUrl) {
      loadHtmlPreview();
    }
  }, [htmlPreviewUrl, loadHtmlPreview]);

  const handleDownloadPdf = async () => {
    if (!pdfDownloadUrl) return;
    setIsDownloadingPdf(true);
    try {
      const res = await apiClient.get(pdfDownloadUrl, { responseType: "blob" });
      const url = URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `Quotation_${quoteNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download PDF:", err);
      const msg = getApiErrorMessage(
        err,
        "Failed to download PDF. Please try again.",
      );
      toast.error(msg);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleEditEstimate = async () => {
    try {
      if (
        sourceCustomQuoteId ||
        estimate?.jobType?.toUpperCase() === "CUSTOM"
      ) {
        navigate(
          `/quotation/custom?id=${sourceCustomQuoteId || estimate?._id}&quotationId=${quotation?._id || id}`,
        );
        return;
      }
      if (estimate) {
        await loadAndEdit(estimate);
      } else if (sourceEstimateId) {
        await loadAndEdit(sourceEstimateId);
      }
    } catch (err) {
      console.error("Failed to load estimate for editing:", err);
      const msg = getApiErrorMessage(
        err,
        "Failed to load estimate into editor. Please try again.",
      );
      toast.error(msg);
    }
  };

  const handleSubmitForApproval = async (note?: string) => {
    const targetId = quotation?._id || id || sourceEstimateId;
    if (!targetId) {
      toast.error("No quotation ID found to submit for approval.");
      return;
    }

    try {
      await submitApprovalMutation.mutateAsync({
        quotationId: quotation?._id || id,
        estimateId: sourceEstimateId,
        note: note?.trim() || undefined,
      });
      toast.success("Submitted for approval successfully");
      void refetch();
    } catch (err) {
      console.error("Failed to submit quotation for approval:", err);
      const msg = getApiErrorMessage(
        err,
        "Failed to submit quotation for approval. Please try again.",
      );
      toast.error(msg);
      throw err;
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center min-h-100 gap-4">
        <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
        <p className="text-sm font-medium text-slate-600">
          Loading quotation details...
        </p>
      </div>
    );
  }

  if (isError || !quotation) {
    return (
      <div className="p-8 space-y-4 max-w-2xl mx-auto text-center">
        <AlertCircle className="h-12 w-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">
          Quotation Not Found
        </h2>
        <p className="text-sm text-slate-600">
          Could not find the requested quotation. It may have been deleted or
          the ID is invalid.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Go Back
          </Button>
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white"
            onClick={() => navigate("/leads/quotation-list")}
          >
            All Quotations
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      {/* Top Action Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={() => navigate("/leads/quotation-list")}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2 text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 leading-tight">
                {customerName}
              </h1>
              {quoteNumber && (
                <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200">
                  Quote #{quoteNumber}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200">
                v{versionNumber}
              </span>
              <QuotationWorkflowBadge status={workflowStatus} />
              {isCustom ? (
                <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-bold text-xs border border-purple-200">
                  Custom Quote
                </span>
              ) : isStorage ? (
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-bold text-xs border border-amber-200">
                  Mini Storage
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200">
                  PEMB
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Send to Customer Button (when approved or sent) */}
          {(workflowStatus === "approved" || workflowStatus === "sent") && (
            <Button
              type="button"
              onClick={() => setShowSendModal(true)}
              className="px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {workflowStatus === "sent"
                ? "Resend to Customer"
                : "Send to Customer"}
            </Button>
          )}

          {/* Submit / Send for Approval Button (strictly when draft) */}
          {workflowStatus === "draft" && (
            <Button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              disabled={submitApprovalMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitApprovalMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileCheck className="h-4 w-4" />
              )}
              {submitApprovalMutation.isPending
                ? "Submitting..."
                : "Send for Approval"}
            </Button>
          )}

          {/* Edit Estimate Button (if backed by estimate) */}
          {sourceEstimateId && (
            <Button
              type="button"
              onClick={handleEditEstimate}
              disabled={isEditingEstimate}
              className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs ${
                isRejected
                  ? "bg-rose-600 hover:bg-rose-700 text-white shadow-md ring-2 ring-rose-300"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
              title={
                isCustomerRejected
                  ? "The customer declined this quotation. Click to edit estimate in generator editor before re-submitting."
                  : isRejected
                    ? "This quotation version was rejected. Click to edit estimate in generator editor before re-submitting."
                    : "Load estimate into generator editor to modify"
              }
            >
              {isEditingEstimate ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileEdit className="h-4 w-4" />
              )}
              {isRejected ? "Edit Estimate to Revise" : "Edit Estimate"}
            </Button>
          )}

          {/* Edit Custom Quote Button (if backed by custom quote) */}
          {sourceCustomQuoteId && (
            <Button
              type="button"
              onClick={() => {
                navigate(
                  `/quotation/custom?id=${sourceCustomQuoteId}&quotationId=${quotation?._id || id}`,
                );
              }}
              className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs ${
                isRejected
                  ? "bg-rose-600 hover:bg-rose-700 text-white shadow-md ring-2 ring-rose-300"
                  : "bg-blue-600 hover:bg-blue-700 text-white"
              }`}
              title="Load custom quote into editor to modify"
            >
              <FileEdit className="h-4 w-4" />
              {isRejected ? "Edit Custom Quote to Revise" : "Edit Custom Quote"}
            </Button>
          )}

          {/* Source Estimate Link Button */}
          {sourceEstimateId && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                navigate(`/quotation/history/${sourceEstimateId}`);
              }}
              className="border-slate-300 text-slate-700 hover:bg-slate-50 px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer bg-white"
            >
              <ExternalLink className="h-4 w-4" />
              Source Estimate
            </Button>
          )}

          {/* Brand Toggle: Steel Building Depot | Storage Materials */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5"
            title={
              isAccepted
                ? "This quotation was accepted by the customer; its company can no longer be changed"
                : "Switch quotation company brand"
            }
          >
            {(
              [
                { value: "SBD", label: "Steel Building Depot" },
                { value: "SM", label: "Storage Materials" },
              ] as const
            ).map((option) => {
              const isActive = currentBrand === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={isAccepted || updateBrandMutation.isPending}
                  onClick={() => handleBrandChange(option.value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isActive
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Download PDF Button */}
          <Button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
            className="bg-[#2B6CB0] hover:bg-[#2C5282] text-white px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            title="Download PDF file"
          >
            {isDownloadingPdf ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isDownloadingPdf ? "Downloading..." : "Download PDF"}
          </Button>
        </div>
      </div>

      {/* Approval Status & Workflow Banner */}
      <QuotationApprovalBanner
        workflowStatus={workflowStatus}
        approval={effectiveApprovalInfo}
        versionNumber={versionNumber}
        sendMethod={quotation?.sendMethod}
        sentTo={quotation?.sentTo}
        sentCc={quotation?.sentCc}
        sentMessage={quotation?.sentMessage}
        approvalMessage={
          quotation?.approvalMessage || effectiveApprovalInfo?.approvalMessage
        }
        approvalNote={
          quotation?.approvalNote || effectiveApprovalInfo?.approvalNote
        }
        clientNotes={lifecycle.clientNotes}
        onEdit={
          sourceEstimateId
            ? handleEditEstimate
            : sourceCustomQuoteId
              ? () =>
                  navigate(
                    `/quotation/custom?id=${sourceCustomQuoteId}&quotationId=${quotation?._id || id}`,
                  )
              : undefined
        }
        isSubmitting={submitApprovalMutation.isPending}
        onSubmitForApproval={
          canSubmit ? () => setShowSubmitModal(true) : undefined
        }
      />

      {/* Document HTML Preview Card */}
      <div id="quotation-preview-section">
        <ServerDocumentPreview
          html={previewHtml}
          isLoading={isPreviewLoading}
          error={previewError}
          onRetry={loadHtmlPreview}
          title={`Quotation Document — ${customerName}`}
          minHeight={850}
        />
      </div>

      {/* Approval History & Audit Trail */}
      <div id="quotation-timeline-section" className="no-print">
        <QuotationApprovalTimeline
          history={timelineHistory}
          versionNumber={versionNumber}
        />
      </div>

      {/* Modals for Approval & Send */}
      <SubmitApprovalModal
        open={showSubmitModal}
        onOpenChange={setShowSubmitModal}
        quotationId={quotation._id}
        estimateId={sourceEstimateId}
        quotationTitle={`Quotation #${quoteNumber} - ${customerName}`}
        quotationNumber={quoteNumber}
        versionNumber={versionNumber}
        totalAmount={
          quotation?.finalPrice
            ? `$${Number(quotation.finalPrice).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`
            : undefined
        }
        isLoading={submitApprovalMutation.isPending}
        onSubmit={handleSubmitForApproval}
        onSuccess={() => {
          void refetch();
        }}
      />

      <SendQuotationModal
        open={showSendModal}
        onOpenChange={setShowSendModal}
        quotationId={quotation._id}
        customerEmail={customerEmail}
        customerName={customerName}
        workflowStatus={workflowStatus}
        versionNumber={versionNumber}
        approvedVersionNumber={approvalInfo?.approvedVersionNumber}
        onSuccess={() => {
          void refetch();
        }}
      />
    </div>
  );
}
