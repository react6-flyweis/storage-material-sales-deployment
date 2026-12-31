import { apiClient } from "@/modules/auth/auth.api";

export const InvoiceStatus = {
  DRAFT: "draft",
  SENT: "sent",
  PAID: "paid",
  OVERDUE: "overdue",
  CANCELLED: "cancelled",
} as const;

export type InvoiceStatus = typeof InvoiceStatus[keyof typeof InvoiceStatus];

export const ApprovalStatus = {
  NOT_SUBMITTED: "not_submitted",
  PENDING_APPROVAL: "pending_approval",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

export type ApprovalStatus =
  (typeof ApprovalStatus)[keyof typeof ApprovalStatus];

export const WorkflowStatus = {
  NOT_SUBMITTED: "not_submitted",
  DRAFT: "draft",
  PENDING_APPROVAL: "pending_approval",
  APPROVED: "approved",
  REJECTED: "rejected",
  SENT: "sent",
  PAID: "paid",
  OVERDUE: "overdue",
  CANCELLED: "cancelled",
} as const;

export type WorkflowStatus =
  (typeof WorkflowStatus)[keyof typeof WorkflowStatus];

export type ApprovalHistoryItem = {
  status: ApprovalStatus | string;
  note?: string | null;
  by?: InvoiceReferencePerson | string | null;
  at?: string | null;
  revision?: number | null;
  version?: number | null;
  versionNumber?: number | null;
};

export type InvoiceApprovalRequest = {
  _id?: string;
  status: ApprovalStatus | string;
  revision: number;
  submittedAt?: string | null;
  submittedBy?: InvoiceReferencePerson | string | null;
  note?: string | null;
  current?: boolean | null;
  closedAt?: string | null;
  closedNote?: string | null;
  reviewedBy?: InvoiceReferencePerson | string | null;
};

export type InvoiceApproval = {
  status?: ApprovalStatus | string | null;
  submittedBy?: InvoiceReferencePerson | string | null;
  submittedAt?: string | null;
  reviewedBy?: InvoiceReferencePerson | string | null;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
  approvedRevision?: number | null;
  history?: ApprovalHistoryItem[] | null;
  approvalRequests?: InvoiceApprovalRequest[] | null;
};

type InvoiceReferencePerson = {
  _id?: string;
  name?: string | null;
  email?: string | null;
  password?: string | null;
  phone?: string | null;
  role?: string | null;
  isActive?: boolean | null;
  passwordChangedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  __v?: number | null;
  resetOtpVerified?: boolean | null;
  resetOtp?: string | null;
  resetOtpExpiry?: string | null;
};

type InvoiceCustomerReference = {
  _id?: string;
  customerId?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
};

export type InvoiceAddress = {
  companyName?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  lines?: string[];
};

export type InvoiceBankDetails = {
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  routingNumber?: string;
  swiftCode?: string;
  iban?: string;
  branchAddress?: string;
  paymentInstructions?: string;
};

export type InvoiceCompanyBrand = "SBD" | "SM";

export type InvoiceCompanyInfo = {
  key: InvoiceCompanyBrand;
  name: string;
  addressLines?: string[];
  email?: string;
  website?: string;
  logoUrl?: string;
};

export type InvoiceBillingDefaults = {
  companyBrand?: InvoiceCompanyBrand;
  company?: InvoiceCompanyInfo;
  companies?: InvoiceCompanyInfo[];
  billingAddress?: InvoiceAddress;
  recipientAddress?: InvoiceAddress;
  bankDetails?: InvoiceBankDetails;
};

export type InvoiceBillingDefaultsResponse = {
  success: boolean;
  message?: string;
  data: InvoiceBillingDefaults;
};

export type UpdateInvoiceBillingPayload = {
  billingAddress?: InvoiceAddress;
  recipientAddress?: InvoiceAddress;
  bankDetails?: InvoiceBankDetails;
};

export type InvoiceDocument = {
  _id: string;
  leadId?: string | null;
  paymentScheduleId?: string | null;
  paymentScheduleStageId?: string | null;
  customerId?: string | InvoiceCustomerReference | null;
  quotationId?: string | null;
  invoiceNumber?: string | null;
  description?: string | null;
  poNumber?: string | null;
  date?: string | null;
  daysToPay?: number | null;
  dueDate?: string | null;
  subtotal?: number | null;
  markupTotal?: number | null;
  tax?: number | null;
  discount?: number | null;
  depositAmount?: number | null;
  totalAmount?: number | null;
  status?: InvoiceStatus | string | null;
  invoiceStatus?: string | null;
  revision?: number | null;
  approval?: InvoiceApproval | null;
  approvalRequests?: InvoiceApprovalRequest[] | null;
  workflowStatus?: WorkflowStatus | string | null;
  lineItems?: InvoiceLineItem[] | null;
  createdBy?: InvoiceReferencePerson | string | null;
  paidBy?: InvoiceReferencePerson | string | null;
  companyBrand?: InvoiceCompanyBrand | null;
  company?: InvoiceCompanyInfo | null;
  billingAddress?: InvoiceAddress | null;
  recipientAddress?: InvoiceAddress | null;
  bankDetails?: InvoiceBankDetails | null;
  sentAt?: string | null;
  sendMethod?: "platform" | "manual" | null;
  sentTo?: string | null;
  sentCc?: string[] | null;
  sentMessage?: string | null;
  paidAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  __v?: number | null;
};

export type InvoiceLineItem = {
  _id?: string;
  id?: string;
  description?: string | null;
  notes?: string | null;
  images?: string[] | null;
  items?: string[] | null;
  rate?: number | null;
  markup?: number | null;
  quantity?: number | null;
  tax?: number | null;
  total?: number | null;
  photos?: string[] | null;
  markupType?: string | null;
  taxType?: string | null;
  effectiveRate?: number | null;
  markupAmount?: number | null;
  taxAmount?: number | null;
};

export type PaymentScheduleStage = {
  _id?: string;
  stageName?: string | null;
  amount?: number | null;
  amountType?: "percentage" | "fixed" | string | null;
  dueDate?: string | null;
  status?: string | null;
  invoiceId?: string | null;
};

export type PaymentScheduleDocument = {
  _id: string;
  leadId?: string | null;
  customerId?: string | null;
  totalAmount?: number | null;
  stages?: PaymentScheduleStage[] | null;
};

export type InvoiceListItem = {
  invoiceNumber: string;
  projectName: string;
  dueDate: string;
  amount: number;
  status: InvoiceStatus | string;
  invoiceStatus?: string | null;
  workflowStatus?: WorkflowStatus | string;
  approval?: InvoiceApproval;
  revision?: number;
  sendMethod?: "platform" | "manual" | string | null;
  invoice: InvoiceDocument;
};

export type InvoicesListResponse = {
  success: boolean;
  message: string;
  data: {
    invoices: InvoiceListItem[];
    total: number;
    page: number;
    limit: number;
  };
};

export type InvoiceListParams = {
  startDate?: string;
  endDate?: string;
  status?: InvoiceStatus | ApprovalStatus | string;
  pending?: boolean | string;
  approvalStatus?: string;
  leadId?: string;
  search?: string;
  page?: number;
  limit?: number;
};

export type InvoiceStats = {
  totalAmount: number;
  totalPaid: number;
  totalUnpaid: number;
  overdue: number;
};

type InvoiceStatsResponse = {
  success: boolean;
  message: string;
  data: InvoiceStats;
};

export type InvoiceDetailResponse = {
  success: boolean;
  message: string;
  data: {
    invoice: Omit<InvoiceDocument, "lineItems"> & {
      lineItems?: InvoiceLineItem[] | null;
    };
    paymentSchedule?: PaymentScheduleDocument | null;
  };
};

export type InvoiceDetail = InvoiceDetailResponse["data"]["invoice"];

export type CreateInvoiceLineItemPayload = {
  description?: string;
  notes?: string;
  images?: string[];
  items?: string[];
  rate: number;
  markup: number;
  quantity: number;
  tax: number;
  total: number;
  markupType?: string;
  taxType?: string;
  effectiveRate?: number;
  markupAmount?: number;
  taxAmount?: number;
};

export type CreateInvoiceDraftPayload = {
  date?: string;
  daysToPay?: number;
  lineItems?: CreateInvoiceLineItemPayload[];
  subtotal?: number;
  markupTotal?: number;
  tax?: number;
  discount?: number;
  depositAmount?: number;
  totalAmount: number;
  paymentScheduleId?: string;
  paymentScheduleStageId?: string;
  billingAddress?: InvoiceAddress;
  recipientAddress?: InvoiceAddress;
  bankDetails?: InvoiceBankDetails;
  companyBrand?: InvoiceCompanyBrand;
};

export type CreateInvoiceDraftResponse = {
  success: boolean;
  message: string;
  data: {
    invoice: InvoiceDocument & {
      quotationId?: string | null;
      paymentScheduleId?: string | null;
      paymentScheduleStageId?: string | null;
      sentAt?: string | null;
      paidAt?: string | null;
      paidBy?: InvoiceReferencePerson | string | null;
    };
  };
};

export async function getInvoiceBillingDefaultsProvider(
  leadId?: string,
  companyBrand?: InvoiceCompanyBrand,
): Promise<InvoiceBillingDefaults> {
  const params: Record<string, string> = {};
  if (leadId) params.leadId = leadId;
  if (companyBrand) params.companyBrand = companyBrand;
  const queryParams = Object.keys(params).length > 0 ? params : undefined;

  try {
    const response = await apiClient.get<InvoiceBillingDefaultsResponse>(
      "/api/common/invoices/billing-defaults",
      {
        params: queryParams,
      },
    );
    return response.data.data;
  } catch (err: unknown) {
    const axiosError = err as { response?: { status?: number } };
    if (axiosError?.response?.status === 404) {
      const fallbackResponse = await apiClient.get<InvoiceBillingDefaultsResponse>(
        "/api/invoices/billing-defaults",
        {
          params: queryParams,
        },
      );
      return fallbackResponse.data.data;
    }
    throw err;
  }
}

export async function updateInvoiceBillingProvider(
  invoiceId: string,
  payload: UpdateInvoiceBillingPayload,
) {
  try {
    const response = await apiClient.put<CreateInvoiceDraftResponse>(
      `/api/common/invoices/${invoiceId}`,
      payload,
    );
    return response.data;
  } catch (err: unknown) {
    const axiosError = err as { response?: { status?: number } };
    if (axiosError?.response?.status === 404) {
      const fallbackResponse = await apiClient.put<CreateInvoiceDraftResponse>(
        `/api/invoices/${invoiceId}`,
        payload,
      );
      return fallbackResponse.data;
    }
    throw err;
  }
}

export async function getInvoiceStatsProvider(params?: {
  leadId?: string;
}): Promise<InvoiceStats> {
  const response = await apiClient.get<InvoiceStatsResponse>(
    "/api/invoices/stats",
    { params },
  );

  return response.data.data;
}

export async function getInvoicesProvider(params: InvoiceListParams = {}) {
  const queryParams = {
    page: params.page ?? 1,
    limit: Math.min(params.limit ?? 20, 100),
    ...(params.startDate ? { startDate: params.startDate } : {}),
    ...(params.endDate ? { endDate: params.endDate } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.pending !== undefined ? { pending: params.pending } : {}),
    ...(params.approvalStatus ? { approvalStatus: params.approvalStatus } : {}),
    ...(params.leadId ? { leadId: params.leadId } : {}),
    ...(params.search ? { search: params.search } : {}),
  };

  try {
    const response = await apiClient.get<InvoicesListResponse>(
      "/api/common/invoices",
      { params: queryParams },
    );
    return response.data;
  } catch (err: unknown) {
    const axiosError = err as { response?: { status?: number } };
    if (axiosError?.response?.status === 404) {
      const fallbackResponse = await apiClient.get<InvoicesListResponse>(
        "/api/invoices",
        { params: queryParams },
      );
      return fallbackResponse.data;
    }
    throw err;
  }
}

export async function getInvoiceDetailProvider(invoiceId: string) {
  try {
    const response = await apiClient.get<InvoiceDetailResponse>(
      `/api/common/invoices/${invoiceId}`,
    );
    return response.data;
  } catch (err: unknown) {
    const axiosError = err as { response?: { status?: number } };
    if (axiosError?.response?.status === 404) {
      const fallbackResponse = await apiClient.get<InvoiceDetailResponse>(
        `/api/invoices/${invoiceId}`,
      );
      return fallbackResponse.data;
    }
    throw err;
  }
}

export async function createInvoiceDraftProvider(
  leadId: string,
  payload: CreateInvoiceDraftPayload,
) {
  try {
    const response = await apiClient.post<CreateInvoiceDraftResponse>(
      `/api/common/leads/${leadId}/invoices`,
      payload,
    );
    return response.data;
  } catch (err: unknown) {
    const axiosError = err as { response?: { status?: number } };
    if (axiosError?.response?.status === 404) {
      const fallbackResponse = await apiClient.post<CreateInvoiceDraftResponse>(
        `/api/leads/${leadId}/invoices`,
        payload,
      );
      return fallbackResponse.data;
    }
    throw err;
  }
}

export async function editInvoiceDraftProvider(
  invoiceId: string,
  payload: Partial<CreateInvoiceDraftPayload>,
) {
  try {
    const response = await apiClient.put<CreateInvoiceDraftResponse>(
      `/api/common/invoices/${invoiceId}`,
      payload,
    );
    return response.data;
  } catch (err: unknown) {
    const axiosError = err as { response?: { status?: number } };
    if (axiosError?.response?.status === 404) {
      const fallbackResponse = await apiClient.put<CreateInvoiceDraftResponse>(
        `/api/invoices/${invoiceId}`,
        payload,
      );
      return fallbackResponse.data;
    }
    throw err;
  }
}

export type SendInvoicePayload = {
  toEmail?: string;
  to?: string;
  cc?: string | string[];
  ccEmail?: string | string[];
  ccEmails?: string | string[];
  message?: string;
  note?: string;
  emailMessage?: string;
  coverNote?: string;
  [key: string]: unknown;
};

export type SendInvoiceResponse = {
  success: boolean;
  message: string;
  data?: {
    invoice?: InvoiceDocument;
    sendMethod?: "platform" | "manual";
    sentTo?: string;
    sentCc?: string[];
    sentMessage?: string;
    messageIncluded?: boolean;
    messageSourceKey?: string;
    pdfAttached?: boolean;
    pdfWarning?: string | null;
    [key: string]: unknown;
  };
};

export async function sendInvoiceProvider(
  invoiceId: string,
  payload?: SendInvoicePayload,
) {
  const response = await apiClient.post<SendInvoiceResponse>(
    `/api/invoices/${encodeURIComponent(invoiceId)}/send`,
    payload || {},
  );

  return response.data;
}

export type MarkInvoiceSentPayload = {
  note?: string;
  message?: string;
  sentAt?: string;
  [key: string]: unknown;
};

export type MarkInvoiceSentResponse = {
  success: boolean;
  message: string;
  data?: {
    invoice?: InvoiceDocument;
    sendMethod?: "manual";
    [key: string]: unknown;
  };
};

export async function markInvoiceSentProvider(
  invoiceId: string,
  payload?: MarkInvoiceSentPayload,
) {
  const response = await apiClient.post<MarkInvoiceSentResponse>(
    `/api/invoices/${encodeURIComponent(invoiceId)}/mark-sent`,
    payload || {},
  );

  return response.data;
}

export type MarkInvoicePaidResponse = {
  success: boolean;
  message: string;
};

export async function markInvoicePaidProvider(invoiceId: string) {
  const response = await apiClient.post<MarkInvoicePaidResponse>(
    `/api/invoices/${invoiceId}/mark-paid`,
  );

  return response.data;
}

export type InvoiceExportParams = {
  startDate?: string;
  endDate?: string;
  status?: InvoiceStatus | ApprovalStatus | string;
  pending?: boolean | string;
  approvalStatus?: string;
  leadId?: string;
  search?: string;
  format: "pdf" | "excel";
};

export async function exportInvoicesProvider(params: InvoiceExportParams) {
  const response = await apiClient.get<Blob>("/api/invoices/export", {
    params,
    responseType: "blob",
  });

  return response.data;
}

export type SubmitApprovalResponse = {
  success: boolean;
  message: string;
  data?: {
    invoice: InvoiceDocument;
  };
};

export async function submitInvoiceForApprovalProvider(
  invoiceId: string,
  payload?: { note?: string },
) {
  const response = await apiClient.post<SubmitApprovalResponse>(
    `/api/invoices/${invoiceId}/submit-approval`,
    payload || {},
  );

  return response.data;
}


