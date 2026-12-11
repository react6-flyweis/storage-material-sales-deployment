import { apiClient } from "@/modules/auth/auth.api";
import type { LeadListFilters, ScoreRangeParams } from "./score-range";
import type { AuthUser } from "../auth/auth.types";
import type { LeadStatusType } from "./leads.utils";
import type { InstallAddress } from "@/types/address.types";

export type ImportLeadsPayload = {
  csv: string;
};

export type LeadCustomerSummary = {
  _id: string;
  firstName: string;
  email?: string;
  isOnline?: boolean;
};

export type LeadFollowUpSummary = {
  _id: string;
  followUpDate: string;
  notes?: string;
  priority?: string;
};

export type LeadListItem = {
  _id: string;
  projectName: string;
  customerId: LeadCustomerSummary;
  jobId: string;
  lifecycleStatus: LeadStatusType;
  quoteValue: number;
  leadScoring?: {
    score: number;
  };
  buildingType: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  location: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  nextFollowUp: LeadFollowUpSummary | null;
  isRaisedToPO?: boolean;
  /** e.g. "chat", "messenger", "manual" — present when the list API returns it. */
  source?: string;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  isArchived?: boolean;
  archiveReason?: string | null;
  archivedAt?: string | null;
  archivedBy?: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  } | string | null;
};

export type LeadsListResponse = {
  success: boolean;
  message: string;
  data: {
    leads: LeadListItem[];
    total: number;
    page: number;
    limit: number;
    listFilters?: LeadListFilters;
  };
};

export type ScoredLeadItem = {
  leadId: string;
  jobId: string;
  projectId: string;
  customerName: string;
  projectName?: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  location: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  lifecycleStatus: string;
  lifecycleHistory?: Array<{
    stage: string;
    changedAt: string;
    changedBy: string | null;
    _id: string;
  }>;
  status: string;
  score: number;
  quoteValue: number;
  temperature: "hot" | "warm" | "cold";
  updatedAt: string;
};

export type ScoredLeadsResponse = {
  success: boolean;
  message: string;
  data: {
    leads: ScoredLeadItem[];
    total: number;
  };
};

export type LeadImportJobStatus = "queued" | "processing" | "completed" | "failed";

export type LeadImportErrorItem = {
  row: number;
  reason: string;
};

export type LeadImportJobData = {
  async?: boolean;
  inProgress?: boolean;
  jobId?: string;
  status: LeadImportJobStatus;
  totalRows: number;
  processedRows: number;
  imported?: number;
  created?: number;
  skipped: number;
  progressPct: number;
  errors?: LeadImportErrorItem[];
  headerRowIndex?: number;
  sheetName?: string;
  sourceFileName?: string;
  processingStartedAt?: string | null;
  processingEndedAt?: string | null;
  errorMessage?: string | null;
};

export type ImportLeadsSyncData = {
  imported?: number;
  created?: number;
  skipped: number;
  totalRows: number;
  errors?: LeadImportErrorItem[];
  headerRowIndex?: number;
  sheetName?: string;
};

export type ImportLeadsApiResponse = {
  success: boolean;
  message: string;
  data: LeadImportJobData & ImportLeadsSyncData;
};

export type ImportLeadsResponse = {
  success: boolean;
  message: string;
  data: {
    created?: number;
    imported?: number;
    skipped: number;
    errors: unknown[];
  };
};

export type GetLeadsParams = {
  page?: number;
  limit?: number;
  search?: string;
  buildingType?: string;
  businessUnit?: string;
  lifecycleStatus?: string;
  startDate?: string;
  endDate?: string;
} & ScoreRangeParams;

export async function getLeadsProvider(params: GetLeadsParams) {
  const response = await apiClient.get<LeadsListResponse>("/api/sales/leads", {
    params,
  });

  return response.data;
}

export async function importLeadsProvider(payload: ImportLeadsPayload) {
  const response = await apiClient.post<ImportLeadsResponse>(
    "/api/sales/leads/import",
    payload,
  );

  return response.data;
}

export type ImportLeadsFileOptions = {
  async?: boolean;
  sync?: boolean;
};

export async function importLeadsFileProvider(
  file: File,
  options?: ImportLeadsFileOptions,
) {
  const formData = new FormData();
  formData.append("file", file);

  const params: Record<string, boolean> = {};
  if (options?.async) {
    params.async = true;
  }
  if (options?.sync) {
    params.sync = true;
  }

  const response = await apiClient.post<ImportLeadsApiResponse>(
    "/api/sales/leads/import",
    formData,
    {
      params,
      headers: {
        // Let Axios and browser automatically set multipart/form-data boundary
        "Content-Type": undefined,
      },
    },
  );

  return response.data;
}

export async function getLeadImportJobStatusProvider(jobId: string) {
  const response = await apiClient.get<ImportLeadsApiResponse>(
    `/api/sales/leads/import/jobs/${jobId}`,
  );

  return response.data;
}

export type GetLeadScoringFilters = {
  startDate?: string;
  endDate?: string;
  status?: string;
  client?: string;
  businessUnit?: string;
};

export async function getScoredLeadsProvider(
  page: number,
  limit: number,
  startDate?: string,
  endDate?: string,
  businessUnit?: string,
) {
  const params: {
    page: number;
    limit: number;
    startDate?: string;
    endDate?: string;
    businessUnit?: string;
  } = { page, limit };
  if (startDate) {
    params.startDate = startDate;
  }
  if (endDate) {
    params.endDate = endDate;
  }
  if (businessUnit && businessUnit !== "all") {
    params.businessUnit = businessUnit;
  }

  const response = await apiClient.get<ScoredLeadsResponse>(
    "/api/sales/leads/by-score",
    { params },
  );

  return response.data;
}

export async function getLeadScoringProvider(
  page = 1,
  limit = 20,
  filters?: GetLeadScoringFilters
) {
  const params: Record<string, string | number> = { page, limit };

  if (filters?.startDate) params.startDate = filters.startDate;
  if (filters?.endDate) params.endDate = filters.endDate;
  if (filters?.status && filters.status !== "all") params.status = filters.status;
  if (filters?.client) params.search = filters.client;
  if (filters?.businessUnit && filters.businessUnit !== "all") params.businessUnit = filters.businessUnit;

  try {
    const response = await apiClient.get<ScoredLeadsResponse>(
      "/api/sales/leads/by-score",
      { params }
    );
    return response.data;
  } catch {
    const response = await apiClient.get<ScoredLeadsResponse>(
      "/api/admin/leads/by-score",
      { params }
    );
    return response.data;
  }
}

export type CreateLeadPayload = {
  customerId: string;
  projectName: string;
  buildingType: string;
  businessUnit?: string | null;
  location: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  source: string;
  quoteValue: number;
  roofStyle: string;
  width: number;
  length: number;
  height: number;
  doors: number;
  windows: number;
  insulation: number;
  leadStatus: string;
  notes?: string;
  /** Optional customer contact. Blank ("") leaves the saved value unchanged. */
  email?: string;
  phone?: string;
  countryCode?: string;
};

export type CreateLeadResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function createLeadProvider(payload: CreateLeadPayload) {
  const response = await apiClient.post<CreateLeadResponse>(
    "/api/sales/leads",
    payload,
  );

  return response.data;
}

export type ExportLeadsParams = {
  search?: string;
  buildingType?: string;
  businessUnit?: string;
  lifecycleStatus?: string;
  startDate?: string;
  endDate?: string;
} & ScoreRangeParams;

export async function exportLeadsProvider(params?: ExportLeadsParams) {
  const response = await apiClient.get<string>("/api/sales/leads/export", {
    params,
    responseType: "text",
  });

  return response.data;
}

export type LeadLookupItem = {
  _id: string;
  customerId: {
    _id: string;
    customerId: string;
    firstName: string;
    lastName: string;
    email?: string;
    phone?: {
      number: string;
      countryCode: string;
    };
  };
  projectName: string;
  jobId: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  location: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  buildingType: string;
  lifecycleStatus: string;
  quoteValue: number;
  assignedSales?: {
    _id: string;
    name: string;
    email: string;
  };
  isRaisedToPO?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type LeadLookupResponse = {
  success: boolean;
  message: string;
  data: {
    leads: LeadLookupItem[];
    total: number;
    page: number;
    limit: number;
  };
};

export async function lookupLeadsProvider(search?: string, page?: number, limit?: number) {
  const response = await apiClient.get<LeadLookupResponse>("/api/leads", {
    params: { search, page, limit },
  });

  return response.data;
}

export type LeadDetailCustomer = {
  _id: string;
  customerId: string;
  firstName: string;
  lastName?: string;
  /** Absent when the customer has no email. */
  email?: string;
  phone?: {
    number: string;
    countryCode: string;
  };
  isOnline?: boolean;
  onlineAt?: string | null;
  lastSeenAt?: string | null;
};

export type LeadScoreBreakdown = {
  projectSize?: { points?: number; reason?: string };
  budgetSignals?: { points?: number; reason?: string };
  timeline?: { points?: number; reason?: string };
  decisionMaker?: { points?: number; reason?: string };
  projectClarity?: { points?: number; reason?: string };
};

export type LeadScoring = {
  score?: number;
  requirements?: string;
  lastScoredAt?: string;
  scoreBreakdown?: LeadScoreBreakdown;
};
export type LeadDetailLead = {
  _id: string;
  customerId: string;
  buildingType: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  location: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  source: string;
  assignedSales?: {
    _id: string;
    email: string;
    phone: string;
    role: string;
    assignedAt: string;
  } | null;
  quoteValue: number;
  lifecycleStatus: string;
  isQuoteReady?: boolean;
  isHandedToSales?: boolean;
  isRaisedToPO?: boolean;
  poStatus?: string | null;
  aiQuoteData?: unknown;
  aiContextSummary?: string;
  aiContextSummaryUpdatedAt?: string;
  assigningHistory?: Array<{
    employeeId: string;
    assignedAt: string;
    method?: string;
    assignedBy?: string | null;
  }>;
  projectName?: string;
  sqft?: string | number | null;
  width?: number | null;
  length?: number | null;
  height?: number | null;
  roofPitch?: string | null;
  roofStyle?: string;
  numDoors?: number;
  numWindows?: number;
  numInsulation?: number;
  notes?: string;
  priority?: "Low" | "Medium" | "High";
  numberOfBuildings?: number;
  isTerminated?: boolean;
  terminationReason?: string;
  terminatedAt?: string | null;
  isArchived?: boolean;
  archiveReason?: string | null;
  archivedAt?: string | null;
  archivedBy?: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  } | string | null;
  leadScoring?: LeadScoring;
  documents?: unknown[];
  createdAt: string;
  updatedAt: string;
  jobId?: string;
  isOnline?: boolean;
  onlineAt?: string | null;
  lastSeenAt?: string | null;
};

export type LeadDetailQuotation = {
  _id: string;
  leadId: string;
  buildingType: string;
  basePrice: number;
  maxPrice: number;
  sqft?: string;
  currency: string;
  roofStyle?: string;
  validTill?: string;
  location?: string;
  paymentTerms?: string;
  specialNote?: string;
  internalNotes?: string;
  priorityLevel?: string;
  status: string;
  sentAt?: string | null;
  createdAt: string;
  updatedAt: string;
  isLatest: boolean;
  includedMaterials?: Array<{
    name: string;
    description?: string;
    quantity?: number;
  }>;
  optionalAddOns?: Array<{
    name: string;
    description?: string;
    price?: number;
  }>;
  width?: number;
  length?: number;
  height?: number;
  leftEaveHeight?: number;
  rightEaveHeight?: number;
  roofSlope?: string;
  windLoad?: string;
  snowLoad?: string;
  estimatedDelivery?: string;
  companyName?: string;
  preparedBy?: string;
  proposalDate?: string;
  validity?: string;
  frameType?: string;
  endwallType?: string;
  girtType?: string;
  purlinType?: string;
  bracingType?: string;
  roofPanel?: string;
  wallPanelType?: string;
  roofColor?: string;
  wallColor?: string;
  trimColor?: string;
  baseAngle?: string;
  shippingCost?: number;
  deliveryType?: string;
  shippingIncluded?: boolean;
  materialCost?: number;
  freightCost?: number;
  markupPercent?: number;
  doors?: Array<{
    doorCategory: string;
    doorType: string;
    size: string;
    qty: number;
    notes: string;
  }>;
  insulation?: Array<{
    insulationType: string;
    thickness: string;
    material: string;
  }>;
  // Fallbacks / flat fields for preview mapping
  insulationTypeRoof?: string;
  insulationThicknessRoof?: string;
  insulationMaterialRoof?: string;
  insulationTypeWall?: string;
  insulationThicknessWall?: string;
  insulationMaterialWall?: string;
  doorType?: string;
  doorSize?: string;
  doorQty?: string | number;
  doorNotes?: string;
  personnelDoorType?: string;
  personnelDoorSize?: string;
  personnelDoorQty?: string | number;
  personnelDoorNotes?: string;
};

export type LeadDetailAuditEntry = {
  _id: string;
  type: string;
  action: string;
  leadId: string;
  customerId: string;
  performedBy?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type LeadDetailActivityEntry = {
  _id: string;
  type?: string;
  action?: string;
  leadId?: string;
  customerId?: string;
  performedBy?: string | null;
  metadata?: {
    activityType?: string;
    notes?: string;
    outcome?: string;
    [key: string]: unknown;
  };
  createdAt: string;
  __v?: number;
};

export type LeadDetailFollowUp = {
  _id: string;
  followUpDate?: string;
  notes?: string;
  priority?: string;
  status?: string;
  type?: string;
  modeOfContact?: string;
  createdAt?: string;
};

export type LeadDetailNote = {
  _id: string;
  note: string;
  addedAt: string;
  addedBy: AuthUser;
};

export type LeadDetailInvoice = {
  _id: string;
  invoiceNumber: string;
  date?: string;
  totalAmount: number;
  status: string;
  sentAt?: string | null;
  paidAt?: string | null;
  createdAt: string;
};

export type LeadDetailPayments = {
  invoices: LeadDetailInvoice[];
  totalPaid: number;
  totalPending: number;
  totalInvoices: number;
};

/** Media on a chat message (Messenger inbound). */
export type ChatAttachment = {
  type: "image" | "video" | "audio" | "file";
  /** S3 public URL when AWS is configured; otherwise a short-lived Facebook CDN URL. */
  url: string;
  title?: string;
  mimeType?: string;
};

export type LeadDetailMessage = {
  _id?: string;
  messageId?: string;
  text?: string;
  content?: string;
  sender?: string | null;
  senderName?: string | null;
  senderType?:
  | "customer"
  | "ai"
  | "employee"
  | "sales"
  | "system"
  | string
  | null;
  senderId?: string | null;
  isRead?: boolean;
  /** Storage enum: website widget, Facebook Messenger, phone call or Meta lead ad form. */
  origin?: "chat" | "messenger" | "call" | "meta_lead";
  /** UI channel id. */
  source?: "website" | "facebook" | "phone" | "facebook_lead_ad";
  /** Human label for the bubble: "Website" | "Facebook" | "Phone" | "Meta lead ad". */
  sourceLabel?: "Website" | "Facebook" | "Phone" | "Meta lead ad" | string;
  leadId?: string;
  callSessionId?: string | null;
  channel?: string | null;
  createdAt?: string;
  updatedAt?: string;
  /** Images / files / video the customer sent. Missing on older rows — treat as []. */
  attachments?: ChatAttachment[];
  /** http(s) URLs the server parsed out of `content`. Missing on older rows — treat as []. */
  links?: string[];
};

export type AiScriptMessage = {
  role: string;
  content: string;
  timestamp: string;
  _id?: string;
};

export type AiScriptSession = {
  _id: string;
  salesEmployeeId?: string;
  leadId?: { _id: string; projectName?: string } | string;
  messages: AiScriptMessage[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
};

/** One answer from a Meta instant form (`name` = Meta field key). */
export type MetaLeadAdField = {
  name: string;
  values: string[];
};

/** Stored Meta lead ad submission — present on detail when lead.source === "meta_lead_ads". */
export type MetaLeadAd = {
  leadgenId?: string;
  formId?: string;
  adId?: string;
  adgroupId?: string;
  pageId?: string;
  submittedAt?: string | null;
  fieldData?: MetaLeadAdField[];
};

export type LeadDetailData = {
  lead: LeadDetailLead;
  customer: LeadDetailCustomer;
  rfq?: {
    aiQuoteData?: unknown;
    aiContextSummary?: string;
  };
  quotations: LeadDetailQuotation[];
  auditLog: LeadDetailAuditEntry[];
  activityLog: LeadDetailActivityEntry[];
  followUps: LeadDetailFollowUp[];
  payments: LeadDetailPayments;
  buildings: unknown[];
  budget: unknown;
  leadNotes: LeadDetailNote[];
  recentMessages: LeadDetailMessage[];
  shipments: unknown[];
  /** Meta instant form answers; null for non-Meta leads (or legacy / failed ingest). */
  metaLeadAd?: MetaLeadAd | null;
};

export type ChatStatusData = {
  leadId: string;
  isChatEnded: boolean;
  chatEndedAt: string | null;
  chatEndedBy: string | null;
  isStaffChatActive: boolean;
  isHandedToSales: boolean;
  isAiActive: boolean;
  canCustomerSend: boolean;
  canStaffSend: boolean;
  isCustomerOnline: boolean;
  /** Thread channel: "website" widget or "facebook" Messenger. */
  channel?: "website" | "facebook";
  leadOnlineAt: string | null;
  leadLastSeenAt: string | null;
  customerOnline: {
    isOnline: boolean;
    onlineAt: string | null;
    lastSeenAt: string | null;
  };
};

export type ChatStatusResponse = {
  success: boolean;
  message: string;
  data: ChatStatusData;
};

/** Send only the fields that change. `lastName: ""` clears the last name. */
export type UpdateLeadCustomerNamePayload = {
  firstName?: string;
  lastName?: string;
};

export type UpdateLeadCustomerNameResponse = {
  success: boolean;
  message?: string;
  data: {
    leadId: string;
    customer: {
      _id: string;
      customerId?: string;
      firstName?: string;
      lastName?: string;
      source?: string;
    };
  };
};

/**
 * Edit the customer's name from a lead (Messenger leads often arrive without one).
 * The lead must be assigned to the logged-in sales user, otherwise 403.
 */
export async function updateLeadCustomerNameProvider(
  leadId: string,
  payload: UpdateLeadCustomerNamePayload,
) {
  const response = await apiClient.put<UpdateLeadCustomerNameResponse>(
    `/api/sales/leads/${encodeURIComponent(leadId)}/customer-name`,
    payload,
  );
  return response.data;
}

export type AiTakeoverResponse = {
  success: boolean;
  message?: string;
  data: {
    status: ChatStatusData;
    /** true when Sam was still replying before this call. */
    wasAiActive: boolean;
    temperature?: "hot" | "warm" | "cold" | string;
    temperatureManual?: boolean;
  };
};

/**
 * Stop Sam (the AI) replying on this lead so staff own the thread.
 * `markHot` defaults to true on the backend (lead becomes hot, manual override).
 */
export async function aiTakeoverProvider(leadId: string, options?: { markHot?: boolean }) {
  const response = await apiClient.put<AiTakeoverResponse>(
    `/api/sales/leads/${encodeURIComponent(leadId)}/ai-takeover`,
    options ?? {},
  );
  return response.data;
}

export type LeadDetailResponse = {
  success: boolean;
  message: string;
  data: LeadDetailData;
};

export async function getLeadDetailProvider(leadId: string) {
  const response = await apiClient.get<LeadDetailResponse>(
    `/api/sales/leads/${leadId}/detail`,
  );

  return response.data;
}

export type EscalateLeadPayload = {
  note: string;
};

export type EscalateLeadResponse = {
  success: boolean;
  message: string;
};

export async function escalateLeadProvider(
  leadId: string,
  payload: EscalateLeadPayload,
) {
  const response = await apiClient.post<EscalateLeadResponse>(
    `/api/sales/leads/${leadId}/escalate`,
    payload,
  );

  return response.data;
}

export type CreateLeadNotePayload = {
  note: string;
};

export type CreateLeadNoteResponse = {
  success: boolean;
  message: string;
};

export async function createLeadNoteProvider(
  leadId: string,
  payload: CreateLeadNotePayload,
) {
  const response = await apiClient.post<CreateLeadNoteResponse>(
    `/api/sales/leads/${leadId}/notes`,
    payload,
  );

  return response.data;
}

export type UpdateLeadNotePayload = {
  note: string;
};

export type UpdateLeadNoteResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function updateLeadNoteProvider(
  leadId: string,
  noteId: string,
  payload: UpdateLeadNotePayload,
) {
  const response = await apiClient.put<UpdateLeadNoteResponse>(
    `/api/sales/leads/${leadId}/notes/${noteId}`,
    payload,
  );

  return response.data;
}

export type DeleteLeadNoteResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function deleteLeadNoteProvider(
  leadId: string,
  noteId: string,
) {
  const response = await apiClient.delete<DeleteLeadNoteResponse>(
    `/api/sales/leads/${leadId}/notes/${noteId}`,
  );

  return response.data;
}

export type MoveLeadToOrdersPayload = {
  poNumber: string;
};

export type MoveLeadToOrdersResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function moveLeadToOrdersProvider(
  leadId: string,
  payload: MoveLeadToOrdersPayload,
) {
  const response = await apiClient.post<MoveLeadToOrdersResponse>(
    `/api/sales/leads/${leadId}/po-order`,
    payload,
  );

  return response.data;
}

export type UpdateLeadLifecyclePayload = {
  lifecycleStatus: string;
};

export type UpdateLeadLifecycleResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function updateLeadLifecycleProvider(
  leadId: string,
  payload: UpdateLeadLifecyclePayload,
) {
  const response = await apiClient.put<UpdateLeadLifecycleResponse>(
    `/api/sales/leads/${leadId}/lifecycle`,
    payload,
  );

  return response.data;
}

export type UpdateLeadTemperaturePayload = {
  temperature: "hot" | "warm" | "cold";
};

export type UpdateLeadTemperatureResponse = {
  success: boolean;
  message: string;
  data?: {
    lead: {
      leadId: string;
      projectId: string;
      temperature: "hot" | "warm" | "cold";
      temperatureManual: boolean;
    };
  };
};

export async function updateLeadTemperatureProvider(
  leadId: string,
  payload: UpdateLeadTemperaturePayload,
) {
  const response = await apiClient.put<UpdateLeadTemperatureResponse>(
    `/api/sales/leads/${leadId}/temperature`,
    payload,
  );

  return response.data;
}

export type LeadAgreement = {
  _id: string;
  url: string;
  fileName: string;
  name: string;
  type: string;
  uploadedAt: string;
  uploadedBy: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
};

export type LeadAgreementResponseData = {
  leadId: string;
  customerId: string;
  projectName: string;
  jobId: string;
  projectId: string;
  agreement: LeadAgreement | null;
  agreementUploadedAt: string | null;
  /** DocuSign state. Missing on older API builds. */
  signature?: ContractSignature;
};

export type ContractSignatureStatus =
  | "not_sent"
  | "sent"
  | "delivered"
  | "viewed"
  | "completed"
  | "declined"
  | "voided"
  | "expired";

export type ContractSigner = {
  role: "customer" | "company";
  name: string;
  email: string;
  recipientId?: string;
  status?: string;
};

export type ContractSignature = {
  envelopeId?: string;
  status: ContractSignatureStatus;
  statusLabel: string;
  signerName: string;
  signerEmail: string;
  ccEmails?: string[];
  companySignerName?: string;
  companySignerEmail?: string;
  message?: string;
  signers?: ContractSigner[];
  documentName: string;
  sentAt?: string | null;
  deliveredAt?: string | null;
  viewedAt?: string | null;
  completedAt?: string | null;
  declinedAt?: string | null;
  voidedAt?: string | null;
  declineReason?: string;
  voidReason?: string;
  signedPdfUrl: string;
  updatedAt?: string;
  canSend: boolean;
  canRemind: boolean;
  canVoid: boolean;
  canDownload: boolean;
};

export type ContractSignatureResponse = {
  success: boolean;
  message: string;
  data: { signature: ContractSignature };
};

export type SendContractPayload = {
  signerName: string;
  signerEmail: string;
  message?: string;
  cc?: string[];
  companySigner?: { name: string; email: string };
};

const contractPath = (leadId: string) =>
  `/api/sales/leads/${encodeURIComponent(leadId)}/contract`;

export async function sendContractProvider(leadId: string, payload: SendContractPayload) {
  const response = await apiClient.post<ContractSignatureResponse>(
    `${contractPath(leadId)}/send`,
    payload,
  );
  return response.data;
}

/** Open envelope: updates the signer and re-sends. Otherwise starts a new envelope. */
export async function resendContractProvider(leadId: string, payload: SendContractPayload) {
  const response = await apiClient.post<ContractSignatureResponse>(
    `${contractPath(leadId)}/resend`,
    payload,
  );
  return response.data;
}

export async function remindContractProvider(leadId: string) {
  const response = await apiClient.post<ContractSignatureResponse>(
    `${contractPath(leadId)}/remind`,
  );
  return response.data;
}

export async function voidContractProvider(leadId: string, reason: string) {
  const response = await apiClient.post<ContractSignatureResponse>(
    `${contractPath(leadId)}/void`,
    { reason },
  );
  return response.data;
}

export type LeadAgreementResponse = {
  success: boolean;
  message: string;
  data: LeadAgreementResponseData;
};

export async function getLeadAgreementProvider(leadId: string) {
  const response = await apiClient.get<LeadAgreementResponse>(
    `/api/sales/leads/${leadId}/agreement`,
  );

  return response.data;
}

export type UpdateLeadBuildingsPayload = {
  numberOfBuildings: number;
};

export type UpdateLeadBuildingsResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function updateLeadBuildingsProvider(
  leadId: string,
  payload: UpdateLeadBuildingsPayload,
) {
  const response = await apiClient.post<UpdateLeadBuildingsResponse>(
    `/api/sales/leads/${leadId}/buildings`,
    payload,
  );

  return response.data;
}

export type UpdateLeadPayload = Partial<CreateLeadPayload> & {
  /** Customer name. firstName cannot be empty when sent; lastName "" clears it. */
  firstName?: string;
  lastName?: string;
};

export type UpdateLeadResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function updateLeadProvider(leadId: string, payload: UpdateLeadPayload) {
  const response = await apiClient.put<UpdateLeadResponse>(
    `/api/sales/leads/${leadId}`,
    payload,
  );

  return response.data;
}

export type GetArchivedLeadsParams = {
  page?: number;
  limit?: number;
  search?: string;
  businessUnit?: string;
};

export async function getArchivedLeadsProvider(
  params: GetArchivedLeadsParams = { page: 1, limit: 20 },
) {
  const response = await apiClient.get<LeadsListResponse>(
    "/api/sales/leads/archived",
    {
      params,
    },
  );

  return response.data;
}

export type ArchiveLeadPayload = {
  reason?: string;
};

export type ArchiveLeadResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function archiveLeadProvider(
  leadId: string,
  payload?: ArchiveLeadPayload,
) {
  const response = await apiClient.put<ArchiveLeadResponse>(
    `/api/sales/leads/${leadId}/archive`,
    payload ?? {},
  );

  return response.data;
}

export type UnarchiveLeadResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

export async function unarchiveLeadProvider(leadId: string) {
  const response = await apiClient.put<UnarchiveLeadResponse>(
    `/api/sales/leads/${leadId}/unarchive`,
  );

  return response.data;
}

export type LeadMediaUploadedBy = {
  _id?: string;
  name?: string;
  email?: string;
  role?: string;
};

export type LeadMediaItem = {
  _id: string;
  url: string;
  name?: string;
  type?: "photo" | "video" | string;
  uploadedAt?: string;
  approvalStatus?: string;
  reviewedAt?: string | null;
  uploadedBy?: LeadMediaUploadedBy | string;
};

export type LeadMediaData = {
  leadId: string;
  projectId?: string;
  projectName?: string;
  documents: LeadMediaItem[];
  photos: LeadMediaItem[];
  videos: LeadMediaItem[];
  total: number;
  photoCount: number;
  videoCount: number;
};

export type LeadMediaResponse = {
  success: boolean;
  message?: string;
  data: LeadMediaData;
};

export type GetLeadMediaParams = {
  type?: "photo" | "video";
};

export async function getLeadMediaProvider(
  leadId: string,
  params?: GetLeadMediaParams,
) {
  const response = await apiClient.get<LeadMediaResponse>(
    `/api/sales/leads/${leadId}/media`,
    {
      params,
    },
  );

  return response.data;
}

// -------------------------------------------------------------
// Voice Call & Transcript APIs
// -------------------------------------------------------------

export type TranscriptChannel = "all" | "chat" | "messenger" | "call" | "summary";

export type TranscriptTabStatus = {
  hasChat: boolean;
  hasCall: boolean;
  hasSummary: boolean;
};

export type TranscriptSummary = {
  text: string;
  updatedAt: string;
};

export type CallTurn = {
  turnId: string;
  role: "ai" | "customer";
  transcript: string;
  createdAt: string;
  messageId?: string;
};

export type CallSession = {
  callSessionId: string;
  twilioCallSid: string;
  status: string;
  fromNumber: string;
  toNumber?: string;
  startedAt: string;
  endedAt?: string | null;
  durationSeconds: number;
  isHandedToSales: boolean;
  turnCount: number;
  turns: CallTurn[];
};

export type LeadTranscriptsData = {
  leadId: string;
  customerId: string;
  projectName: string;
  jobId: string;
  tabs: TranscriptTabStatus;
  summary?: TranscriptSummary;
  messages?: LeadDetailMessage[];
  chat?: {
    messageCount: number;
    messages: LeadDetailMessage[];
  };
  messenger?: {
    messageCount?: number;
    messages: LeadDetailMessage[];
  };
  call?: {
    sessionCount: number;
    turnCount: number;
    sessions: CallSession[];
  };
};

export type LeadTranscriptsResponse = {
  success: boolean;
  data: LeadTranscriptsData;
};

export type LeadCallItem = {
  callSessionId: string;
  twilioCallSid: string;
  status: string;
  fromNumber: string;
  toNumber?: string;
  startedAt: string;
  endedAt?: string | null;
  durationSeconds: number;
  isHandedToSales: boolean;
};

export type LeadCallsResponse = {
  success: boolean;
  data: {
    calls: LeadCallItem[];
    total: number;
    page: number;
    limit: number;
  };
};

export type CallDetailResponse = {
  success: boolean;
  data: {
    call: LeadCallItem & { leadId: string };
    turns: CallTurn[];
  };
};

export async function getLeadTranscriptsProvider(
  leadId: string,
  channel: TranscriptChannel = "all",
): Promise<LeadTranscriptsResponse> {
  const response = await apiClient.get<LeadTranscriptsResponse>(
    `/api/sales/leads/${leadId}/transcripts`,
    {
      params: { channel },
    },
  );

  return response.data;
}

export async function getLeadCallsProvider(
  leadId: string,
  page = 1,
  limit = 20,
): Promise<LeadCallsResponse> {
  const response = await apiClient.get<LeadCallsResponse>(
    `/api/sales/leads/${leadId}/calls`,
    {
      params: { page, limit },
    },
  );

  return response.data;
}

export async function getCallDetailProvider(
  callSessionId: string,
): Promise<CallDetailResponse> {
  const response = await apiClient.get<CallDetailResponse>(
    `/api/sales/calls/${callSessionId}`,
  );

  return response.data;
}


