import SuccessDialog from "@/components/success-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import UpdateStatusDialog from "@/pages/customers/customer-detail/update-status-dialog";
import {
  Building2,
  Calendar,
  MapPin,
  Phone,
  Mail,
  // User,
  FileText,
  CircleDollarSign,
  Flag,
  Pencil,
  Trash2,
  Loader2,
  Briefcase,
} from "lucide-react";
import { formatBusinessUnit } from "@/modules/leads/business-unit";
import { formatInstallAddress } from "@/lib/address";
import { useMemo, useState } from "react";
import type { LeadDetailData } from "@/modules/leads/leads.api";
import {
  formatLeadCurrency,
  formatLeadDate,
  formatLeadDateTime,
  formatLifecycleStatus,
  getLeadProjectName,
  // getAssignedEmployeeName,
} from "@/modules/leads/leads.utils";
import { formatPhone } from "@/lib/utils";
import {
  getCleanEmail,
  getCleanPhone,
  getCustomerFullName,
  getLeadSourceBadge,
  isMetaLeadAdLead,
  isOptionalContactLead,
} from "@/lib/chat-source";
import EditCustomerNameDialog from "@/components/leads/edit-customer-name-dialog";
import ChannelBadge from "@/components/leads/channel-badge";
import MetaLeadFormCard from "@/components/leads/meta-lead-form-card";
import {
  useUpdateLeadLifecycleMutation,
  useDeleteLeadNoteMutation,
} from "@/modules/leads/leads.hooks";
import { useAuthStore } from "@/modules/auth/auth.store";
import { AddNotesDialog } from "@/pages/customers/customer-detail/add-notes-dialog";
import type { LeadDetailNote } from "@/modules/leads/leads.api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import AddBuildingDialog from "@/components/leads/add-building-dialog";
import {
  LEAD_LIFECYCLE_STEPS,
  getLeadLifecycleBadgeClassName,
  getLeadLifecycleBadgeDotClassName,
  getLeadLifecycleStepId,
  getLeadLifecycleStatusLabel,
} from "@/modules/leads/lifecycle-statuses";
import {
  buildLeadScoreBreakdown,
  getLeadScoreFillColorClass,
  getLeadScoreTag,
  getLeadScoreTextColorClass,
} from "@/modules/leads/leads.scoring";
import { Badge } from "@/components/ui/badge";
import ProjectConstructionTasksCard, {
  type ConstructionTask,
} from "@/components/leads/project-construction-tasks-card";

type BasicDetailsProps = {
  lead: LeadDetailData;
  leadId?: string;
  constructionTasks?: ConstructionTask[];
  showConstructionTasks?: boolean;
};

export default function BasicDetails({
  lead,
  leadId,
  constructionTasks,
  showConstructionTasks = true,
}: BasicDetailsProps) {
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<LeadDetailNote | null>(null);
  const [deletingNote, setDeletingNote] = useState<LeadDetailNote | null>(null);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);

  const currentUser = useAuthStore((state) => state.user);
  const updateLifecycleStatusMutation = useUpdateLeadLifecycleMutation();
  const deleteLeadNoteMutation = useDeleteLeadNoteMutation();

  const leadData = lead?.lead;
  const customer = lead?.customer;
  const latestQuotation =
    lead?.quotations.find((quotation) => quotation.isLatest) ??
    lead?.quotations[0];
  const sortedFollowUps = [...(lead?.followUps ?? [])].sort((left, right) => {
    const leftTime = left.followUpDate
      ? new Date(left.followUpDate).getTime()
      : 0;
    const rightTime = right.followUpDate
      ? new Date(right.followUpDate).getTime()
      : 0;

    return leftTime - rightTime;
  });
  const nextFollowUp = sortedFollowUps[0];

  const apiScoreBreakdown = lead?.lead.leadScoring?.scoreBreakdown;
  const normalizedScore = lead?.lead.leadScoring?.score ?? 0;
  const scoreBreakdown = buildLeadScoreBreakdown(apiScoreBreakdown);

  const projectTitle = getLeadProjectName(leadData as Record<string, unknown>, customer);
  const projectReference = leadData?.jobId || "—";
  const statusLabel = leadData?.lifecycleStatus
    ? formatLifecycleStatus(leadData.lifecycleStatus)
    : "—";
  const statusClassName = getLeadLifecycleBadgeClassName(
    leadData?.lifecycleStatus,
  );
  const statusDotClassName = getLeadLifecycleBadgeDotClassName(
    leadData?.lifecycleStatus,
  );
  const buildingType = leadData?.buildingType || "—";
  const quoteValue = formatLeadCurrency(
    leadData?.quoteValue ?? 0,
    latestQuotation?.currency ?? "USD",
  );
  const createdOn = formatLeadDate(leadData?.createdAt);
  const location = formatInstallAddress(leadData?.installAddress, leadData?.location);
  // Messenger / Meta lead ad leads may legitimately have no email or phone.
  const isMessenger = isOptionalContactLead(leadData);
  const isMetaLead = isMetaLeadAdLead(leadData);
  const sourceBadge = getLeadSourceBadge(leadData?.source);
  const missingContactLabel = isMessenger ? "Not provided" : null;
  // Messenger leads often have no real name (or a "Facebook" placeholder) — staff can add one.
  const customerFullName = getCustomerFullName(customer);
  const contactName = customerFullName || "-";
  const editNameLeadId = leadId ?? leadData?._id;
  // Hides legacy Messenger placeholders (fb-…@pending.messenger.local, "+0 <PSID>").
  const cleanPhone = getCleanPhone(customer?.phone);
  const contactPhone = cleanPhone
    ? formatPhone(cleanPhone.number, cleanPhone.countryCode)
    : (missingContactLabel ?? "No phone");
  const hasContactPhone = Boolean(cleanPhone);
  const contactEmail = getCleanEmail(customer?.email);
  const contactAddress = formatInstallAddress(leadData?.installAddress, leadData?.location);
  // const assignedToName =
  //   getAssignedEmployeeName(lead?.auditLog ?? []) ||
  //   (leadData?.assignedSales ?? "Unassigned");
  // const assignmentSummary = leadData?.assignedSales
  //   ? "Sales rep assigned to this lead"
  //   : "No sales rep assigned yet";
  const signedAgreementSummary = leadData?.documents?.length
    ? `${leadData.documents.length} document${leadData.documents.length === 1 ? "" : "s"} attached`
    : "No signed agreement uploaded";
  const activeStatus =
    selectedStatus ?? leadData?.lifecycleStatus ?? "initial_contact";
  const currentStepId = getLeadLifecycleStepId(activeStatus);
  const allowedManualStatuses = [
    "proposal_sent",
    "negotiation",
    "deal_closed",
    "payment_done",
    ...(currentStepId < 2 ? ["requirements_gathered"] : []),
  ];
  const hasSelectableNextStep = LEAD_LIFECYCLE_STEPS.some(
    (step) =>
      allowedManualStatuses.includes(step.value) &&
      step.id > currentStepId
  );
  const signedAgreementDate = nextFollowUp?.followUpDate
    ? `Next follow-up: ${formatLeadDate(nextFollowUp.followUpDate)}`
    : "No follow-up scheduled";
  // const leadStartDate = formatLeadDate(leadData?.createdAt);
  const targetCompletionDate = latestQuotation?.validTill
    ? formatLeadDate(latestQuotation.validTill)
    : "—";
  // const assignedPlanner = leadData?.assignedSales ?? "—";
  const priorityLabel =
    latestQuotation?.priorityLevel ?? nextFollowUp?.priority ?? "—";
  const nextStepLabel = (() => {
    const activeStepIndex = LEAD_LIFECYCLE_STEPS.findIndex(
      (step) => step.value === activeStatus,
    );
    const nextStep = LEAD_LIFECYCLE_STEPS[activeStepIndex + 1];

    return nextStep
      ? getLeadLifecycleStatusLabel(nextStep.value)
      : "No further steps";
  })();

  const selectedStepId = useMemo(
    () => getLeadLifecycleStepId(activeStatus),
    [activeStatus],
  );
  const totalLifecycleSteps = LEAD_LIFECYCLE_STEPS.length;
  const progressWidth =
    totalLifecycleSteps > 1
      ? ((selectedStepId - 1) / (totalLifecycleSteps - 1)) * 100
      : 0;
  const currentLifecycleStep =
    LEAD_LIFECYCLE_STEPS.find((step) => step.value === activeStatus) ??
    LEAD_LIFECYCLE_STEPS[0];
  const currentLifecycleLabel = currentLifecycleStep
    ? getLeadLifecycleStatusLabel(currentLifecycleStep.value)
    : "—";
  const noOfBuildings = lead.lead.numberOfBuildings

  const handleOpenStatusDialog = () => {
    setStatusDialogOpen(true);
  };

  const handleSaveStatus = async (status: string) => {
    if (!leadData?._id) {
      return;
    }

    await updateLifecycleStatusMutation.mutateAsync({
      leadId: leadData._id,
      lifecycleStatus: status,
    });

    setSelectedStatus(status);
    setSuccessDialogOpen(true);
  };

  const canManageNote = (note: LeadDetailNote) => {
    if (!currentUser) return false;
    return (
      currentUser._id === note.addedBy?._id ||
      currentUser.email === note.addedBy?.email
    );
  };

  const handleConfirmDelete = async () => {
    if (!leadData?._id || !deletingNote?._id) {
      return;
    }

    setDeleteErrorMessage(null);
    try {
      await deleteLeadNoteMutation.mutateAsync({
        leadId: leadData._id,
        noteId: deletingNote._id,
      });
      setDeletingNote(null);
    } catch (error) {
      setDeleteErrorMessage(
        error instanceof Error ? error.message : "Failed to delete note. Please try again."
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Basic Info Card */}
      <Card data-tour="lead-basic-info-card" className="">
        <CardHeader className="border-b  flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FC]">
              <Building2 className="h-6 w-6 text-[#1D51A4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold text-slate-800">
                  {projectTitle}
                </h2>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-medium ${statusClassName}`}
                >
                  <span
                    className={`mr-1.5 h-1.5 w-1.5 rounded-full ${statusDotClassName}`}
                  ></span>
                  {statusLabel}
                </span>
                <Badge
                  variant="outline"
                  className="text-xs font-normal border-slate-200 text-slate-700 bg-slate-50"
                >
                  {formatBusinessUnit(leadData?.businessUnit, leadData?.businessUnitLabel)}
                </Badge>
                {sourceBadge ? (
                  <ChannelBadge
                    source={sourceBadge.source}
                    label={sourceBadge.label}
                    size="sm"
                  />
                ) : null}
              </div>
              <p className="text-[13px] text-slate-500 mt-1">
                {projectReference}
              </p>
            </div>
          </div>

          <AddBuildingDialog
            leadId={leadData?._id}
            currentNoOfBuildings={noOfBuildings}
          />
        </CardHeader>

        <CardContent className="pb-4 border-b">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <div className="flex items-center gap-3">
              <div>
                <Briefcase className="h-5 w-5 text-slate-600" />
              </div>
              <div>
                <p className="">Business Unit</p>
                <p className="text-sm text-muted-foreground">
                  {formatBusinessUnit(leadData?.businessUnit, leadData?.businessUnitLabel)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="">Building Type</p>
                <p className="text-sm text-muted-foreground">{buildingType}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="">No. of Buildings</p>
                <p className="text-sm text-muted-foreground">{noOfBuildings}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <CircleDollarSign className="h-5 w-5" />
              </div>
              <div>
                <p className="">Quote Value</p>
                <p className="text-sm text-muted-foreground">{quoteValue}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="">Created On</p>
                <p className="text-sm text-muted-foreground">{createdOn}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div>
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="">Location</p>
                <p className="text-sm text-muted-foreground">{location}</p>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="">
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h3 className="text-[14px] font-semibold text-slate-800">
                Contact Information
              </h3>
              <div className="bg-[#F8FAFC] rounded-xl p-4 flex gap-4">
                <div className="flex-1 space-y-2">
                  <div className="mb-1 flex items-center gap-1.5">
                    <p>{contactName}</p>
                    {editNameLeadId ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-1.5 text-xs text-slate-500 hover:text-slate-800"
                        onClick={() => setIsEditNameOpen(true)}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        {customerFullName ? "Edit" : "Add name"}
                      </Button>
                    ) : null}
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="flex text-[13px]">
                      <span className="text-slate-500 w-16">Phone</span>
                      <span
                        className={`font-medium ${hasContactPhone ? "text-slate-800" : "text-slate-400"}`}
                      >
                        {contactPhone}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Mail className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="flex text-[13px]">
                      <span className="text-slate-500 w-16">Email</span>
                      {contactEmail ? (
                        <a
                          href={`mailto:${contactEmail}`}
                          className="font-medium text-[#1D51A4] hover:underline"
                        >
                          {contactEmail}
                        </a>
                      ) : (
                        <span className="font-medium text-slate-400">
                          {missingContactLabel ?? "No email"}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="flex text-sm">
                      <span className="text-slate-500 w-16">Address</span>
                      <span className="font-medium text-slate-800">
                        {contactAddress}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* <div className="space-y-4">
              <h3 className="text-[14px] font-semibold text-slate-800">
                Assignment
              </h3>
              <div className="bg-[#F8FAFC] rounded-xl p-4 flex items-start gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A] shrink-0">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="">
                    Assigned to:
                    <span className="text-sm text-muted-foreground">
                      {assignedToName}
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {assignmentSummary}
                  </p>
                </div>
              </div>
            </div> */}

            <div className="space-y-4">
              <h3 className="text-[14px] font-semibold text-slate-800">
                Signed Contract/Agreement
              </h3>
              <div className="bg-[#F8FAFC] rounded-xl p-4 flex items-start gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A] shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="">Signed contract/Agreement</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {signedAgreementSummary}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {signedAgreementDate}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardFooter>
      </Card>

      {/* Meta lead ad instant form — answers not already mapped to lead / customer */}
      <MetaLeadFormCard metaLeadAd={lead?.metaLeadAd} isMetaLead={isMetaLead} />

      {/* Notes Section */}
      <Card className="p-6 gap-0" data-tour="lead-notes-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[16px] font-bold text-slate-800">Notes</h3>
          <AddNotesDialog leadId={leadData?._id} />
        </div>
        <div className="space-y-4 text-[13px] text-slate-600">
          {lead?.leadNotes?.length ? (
            <div className="divide-y divide-slate-100">
              {lead?.leadNotes?.map((note) => {
                const canManage = canManageNote(note);

                return (
                  <div
                    key={note._id}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 group"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <p className="whitespace-pre-line text-slate-700 leading-relaxed break-words [overflow-wrap:anywhere]">
                        {note.note}
                      </p>
                      <p className="text-xs flex items-center text-muted-foreground gap-2 flex-wrap">
                        <span className="font-medium text-slate-600 truncate max-w-[200px]">
                          {note.addedBy?.name || "Unknown"}
                        </span>
                        <span>•</span>
                        <span>{formatLeadDate(note.addedAt)}</span>
                      </p>
                    </div>

                    {canManage && (
                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-500 hover:text-[#1D51A4] hover:bg-slate-100"
                          title="Edit note"
                          onClick={() => setEditingNote(note)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="sr-only">Edit note</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-500 hover:text-red-600 hover:bg-red-50"
                          title="Delete note"
                          onClick={() => {
                            setDeleteErrorMessage(null);
                            setDeletingNote(note);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="sr-only">Delete note</span>
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-6 text-center text-slate-500">
              <p className="font-medium text-slate-800 mb-1">No notes yet</p>
              <p className="text-sm">
                Add notes to keep track of communications.
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Edit Note Dialog */}
      <AddNotesDialog
        leadId={leadData?._id}
        noteToEdit={editingNote}
        open={Boolean(editingNote)}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setEditingNote(null);
          }
        }}
      />

      {/* Delete Note Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingNote)}
        onOpenChange={(isOpen) => {
          if (!isOpen && !deleteLeadNoteMutation.isPending) {
            setDeletingNote(null);
            setDeleteErrorMessage(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-slate-900">
              Delete Note
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Are you sure you want to delete this note? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {deletingNote && (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 italic max-h-24 overflow-y-auto break-words [overflow-wrap:anywhere]">
              &quot;{deletingNote.note}&quot;
            </div>
          )}

          {deleteErrorMessage && (
            <p className="text-sm text-destructive">{deleteErrorMessage}</p>
          )}

          <DialogFooter className="flex items-center sm:justify-end gap-2">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={deleteLeadNoteMutation.isPending}
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteLeadNoteMutation.isPending}
              onClick={handleConfirmDelete}
            >
              {deleteLeadNoteMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Project Specifications Card */}
      <div data-tour="lead-specs-card" className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-7 h-7 rounded-md bg-[#e8f5e9] flex items-center justify-center text-[#2e7d32]">
            <Flag className="w-4 h-4" />
          </div>
          <h3 className="text-base font-semibold text-gray-900">
            Project Specifications
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* 1. Width */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Width</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.width ? `${leadData.width} ft` : "N/A"}
            </span>
          </div>

          {/* 2. Length */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Length</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.length ? `${leadData.length} ft` : "N/A"}
            </span>
          </div>

          {/* 3. Height */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Height</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.height ? `${leadData.height} ft` : "N/A"}
            </span>
          </div>

          {/* 4. Doors */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Doors</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.numDoors ?? "0"}
            </span>
          </div>

          {/* 5. Windows */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Windows</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.numWindows ?? "0"}
            </span>
          </div>

          {/* 6. Insulation */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Insulation</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.numInsulation ?? "0"}
            </span>
          </div>

          {/* 7. Roof Pitch */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Roof Pitch</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.roofPitch || "N/A"}
            </span>
          </div>

          {/* 8. Roof Style */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Roof Style</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.roofStyle || "N/A"}
            </span>
          </div>

          {/* 9. Building Type */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
            <span className="text-sm text-gray-600">Building Type</span>
            <span className="text-sm font-bold text-gray-900">
              {leadData?.buildingType || "N/A"}
            </span>
          </div>
        </div>
      </div>

      {/* Project Lifecycle */}
      <Card className="" data-tour="lead-lifecycle-status">
        <CardHeader>
          <CardTitle>Project Lifecycle</CardTitle>
        </CardHeader>

        <CardContent>
          <div className="relative min-w-225 mb-8">
            <div className="absolute top-3.5 mx-5 bg-[#1D51A4] left-3 right-3 h-0.5  "></div>
            <div
              className="absolute top-2.75 left-3 h-0.5 bg-[#1D51A4] -z-10"
              style={{ width: `${progressWidth}%` }}
            ></div>

            <div className="flex justify-between">
              {LEAD_LIFECYCLE_STEPS.map((step) => {
                const isCompleted = step.id < selectedStepId;
                const isCurrent = step.id === selectedStepId;

                return (
                  <div
                    key={step.id}
                    className="flex flex-col items-center group relative w-16"
                  >
                    <div
                      className={`flex size-8 items-center justify-center rounded-full  font-semibold mb-2 z-10 transition-colors
                      ${isCompleted
                          ? "bg-[#16A34A] text-white border-2 border-white"
                          : isCurrent
                            ? "bg-[#1D51A4] text-white border-2 border-white"
                            : "bg-white border-2 border-[#E2E8F0] text-slate-400"
                        }`}
                    >
                      {step.id}
                    </div>
                    <div className="text-center font-medium">
                      <p
                        className={`text-[11px] whitespace-pre-line leading-tight ${isCurrent ? "text-[#1D51A4]" : "text-slate-600"}`}
                      >
                        {step.label}
                      </p>
                      {step.labelSub && (
                        <p className="text-[10px] text-slate-400 whitespace-pre-line mt-1">
                          {step.labelSub}
                        </p>
                      )}
                      {step.date && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          {step.date}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-[#F8FAFC] rounded-xl p-5 mb-5 border border-slate-100 divide-x divide-slate-600">
            <div>
              <p className=" mb-1">
                Progress ({selectedStepId} of {totalLifecycleSteps})
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Current step: {currentLifecycleLabel}
              </p>
            </div>

            <div>
              <div className="flex items-start gap-3 mb-4">
                <Calendar className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="font-semibold">Lead Assigned</p>
                  <p className="text-sm text-muted-foreground">
                    {leadData?.assignedSales?.assignedAt
                      ? formatLeadDate(leadData.assignedSales.assignedAt)
                      : "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="font-semibold">Payment Done</p>
                  <p className="text-sm text-muted-foreground">-</p>
                </div>
              </div>
            </div>

            <div>
              {/* <p className=" mb-0.5 font-semibold">Assigned Sales</p>
              <p className="text-sm text-muted-foreground mb-2">
                {assignedPlanner}
              </p> */}
              <p className=" mb-0.5 font-semibold">Priority</p>
              <p className="inline-flex items-center rounded-lg bg-[#FEF3C7] px-2 py-0.5 text-[13px] font-medium text-[#D97706]">
                {priorityLabel}
              </p>
            </div>

            <div>
              <p className=" mb-1 ">Next Step</p>
              <p className="text-sm text-muted-foreground">{nextStepLabel}</p>
              {nextStepLabel && (
                <p className="text-xs text-muted-foreground mt-1">
                  Automatically sent to admin and accounts
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="default"
              className="bg-[#1D51A4] hover:bg-[#1D51A4]/90 text-white rounded-[6px]"
              onClick={handleOpenStatusDialog}
              disabled={
                updateLifecycleStatusMutation.isPending ||
                !leadData?._id ||
                !hasSelectableNextStep
              }
            >
              Update Step Status
            </Button>
            {/* <Button
              variant="outline"
              className="border-[#1D51A4] text-[#1D51A4] hover:bg-slate-50 rounded-[6px]"
            >
              Add Notes
            </Button> */}
            <AddNotesDialog leadId={leadData?._id} />
          </div>

          <UpdateStatusDialog
            key={statusDialogOpen ? `open-${activeStatus}` : "closed"}
            open={statusDialogOpen}
            currentStatus={activeStatus}
            steps={LEAD_LIFECYCLE_STEPS}
            onOpenChange={setStatusDialogOpen}
            onSave={handleSaveStatus}
          />

          <SuccessDialog
            open={successDialogOpen}
            onClose={() => setSuccessDialogOpen(false)}
            title="Status Updated Successfully"
          />
        </CardContent>
      </Card>

      {/* Project Construction Task */}
      {showConstructionTasks && (
        <ProjectConstructionTasksCard
          leadId={leadId || leadData?._id}
          tasks={constructionTasks}
        />
      )}

      {/* Grid: Status, Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 items-center">
          <div className="w-full flex justify-start mb-4">
            <h3 className="text-[16px] font-bold text-slate-800">
              Project Status
            </h3>
          </div>

          <div className="relative w-32 h-32 mb-6">
            {/* SVG Circle Progress */}
            <svg
              className="w-full h-full transform -rotate-90"
              viewBox="0 0 100 100"
            >
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="currentColor"
                strokeWidth="10"
                fill="transparent"
                className="text-slate-200"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="currentColor"
                strokeWidth="10"
                fill="transparent"
                strokeDasharray="251.2"
                strokeDashoffset={
                  251.2 - (251.2 * selectedStepId) / totalLifecycleSteps
                }
                className="text-[#1D51A4]"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="">Step</span>
              <span className="text-[28px] font-bold text-slate-800 leading-none">
                {selectedStepId}
              </span>
              <span className="text-[11px] text-slate-500">
                of {totalLifecycleSteps}
              </span>
            </div>
          </div>

          <div className="w-full text-left space-y-4">
            <div>
              <p className="">Current step</p>
              <p className="text-[14px] font-medium text-[#1D51A4]">
                {currentLifecycleLabel}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="h-4 w-4 text-slate-600" />
                <p className="text-[13px] font-semibold text-slate-800">
                  Started on
                </p>
              </div>
              <p className="text-[13px] text-slate-500 ml-6">
                {formatLeadDate(leadData?.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-[13px] font-semibold text-slate-800 mb-1">
                Estimate Completion
              </p>
              <p className="text-[13px] text-slate-500">
                {targetCompletionDate}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-[16px] font-bold text-slate-800 mb-6">
            Recent Activity
          </h3>
          <div className="relative pl-6 space-y-6">
            <div className="absolute left-2.25 top-2 bottom-2 w-px bg-slate-200"></div>

            {lead?.activityLog && lead.activityLog.length > 0 ? (
              lead.activityLog.map((entry, index) => {
                const id = entry._id ?? index;
                const title =
                  entry?.metadata?.activityType ||
                  entry.action ||
                  entry.type ||
                  "";
                const message = entry?.metadata?.notes ?? "";
                const outcome = entry?.metadata?.outcome
                  ? ` — ${entry.metadata.outcome}`
                  : "";
                const timestamp = formatLeadDateTime(entry.createdAt);

                return (
                  <div key={id} className="relative">
                    <div className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-white border-[3px] border-[#8B5CF6]"></div>
                    <p className="text-sm text-muted-foreground">{title}</p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
                      <Calendar className="h-3 w-3" /> {timestamp}
                    </p>
                    {message && (
                      <p className="text-[13px] text-slate-600 mt-2 whitespace-pre-line">
                        {message}
                        <span className="">{outcome}</span>
                      </p>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8 text-slate-500">
                <Calendar className="mx-auto h-6 w-6 text-slate-400" />
                <p className="font-medium mt-2">No recent activity</p>
                <p className="text-sm mt-1">
                  Activity will appear here when available.
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div data-tour="lead-scoring-card" className="grid grid-cols-1 lg:grid-cols-3 lg:w-3/4 gap-4">
        <div className="p-4 rounded-lg border bg-white">
          <div className="text-xs tracking-wider text-gray-500 font-semibold">
            LEAD SCORING
          </div>
          <div className="mt-3 flex items-end gap-2">
            <span
              className={`text-4xl font-bold leading-none ${getLeadScoreTextColorClass(
                normalizedScore,
              )}`}
            >
              {normalizedScore}
            </span>
            <span className="text-gray-400 text-lg">/100</span>
          </div>
          <div className="mt-3">
            <Badge
              variant="secondary"
              className={`${getLeadScoreFillColorClass(normalizedScore)} text-white`}
            >
              {getLeadScoreTag(normalizedScore)}
            </Badge>
          </div>
        </div>

        <div className="lg:col-span-2 p-4 rounded-lg border bg-white">
          <div className="text-xs tracking-wider text-gray-500 font-semibold mb-3">
            SCORE BREAKDOWN
          </div>

          <div className="space-y-3">
            {scoreBreakdown.map((item) => {
              const itemPercent = Math.max(
                0,
                Math.min(100, (item.value / item.max) * 100),
              );
              return (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium text-gray-800">
                      {item.label}
                    </span>
                    <span
                      className={`font-semibold ${getLeadScoreTextColorClass(
                        item.value,
                      )}`}
                    >
                      {item.value}/{item.max}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getLeadScoreFillColorClass(
                        item.value,
                      )}`}
                      style={{ width: `${itemPercent}%` }}
                    />
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{item.hint}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {editNameLeadId ? (
        <EditCustomerNameDialog
          open={isEditNameOpen}
          onOpenChange={setIsEditNameOpen}
          leadId={editNameLeadId}
          firstName={customer?.firstName}
          lastName={customer?.lastName}
        />
      ) : null}
    </div>
  );
}
