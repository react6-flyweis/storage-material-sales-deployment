import { useEffect, useRef, useState } from "react";
import steelLogo from "@/assets/steel-building-depot-logo.png";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { Calendar, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router";
import InvoiceLineItem from "./invoice-line-item";
import AddMarkupDialog from "@/components/invoice/add-markup-dialog";
import AddDiscountDialog from "@/components/invoice/add-discount-dialog";
import AddDepositDialog from "@/components/invoice/add-deposit-dialog";
import PaymentScheduleDialog from "@/components/invoice/payment-schedule-dialog";
import EditAddressDialog from "@/components/invoice/edit-address-dialog";
import EditBankInfoDialog from "@/components/invoice/edit-bank-info-dialog";
// import AddClientDialog from "@/components/invoice/add-client-dialog";
// import CustomerProjectSelector from "@/components/invoice/customer-project-selector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  useCreateInvoiceMutation,
  useEditInvoiceMutation,
  useInvoiceBillingDefaultsQuery,
} from "@/modules/invoices/invoices.hooks";
import {
  usePaymentScheduleByLeadQuery,
  useCreatePaymentScheduleMutation,
  useUpdatePaymentScheduleMutation,
} from "@/modules/payment-schedules/payment-schedules.hooks";
import { useLatestApprovedTaxByLeadQuery } from "@/modules/quotations/quotations.hooks";
import {
  getDepositFromScheduleStages,
  isDepositStageName,
  paymentScheduleToDialogValues,
} from "@/modules/payment-schedules/payment-schedules.utils";
import type {
  InvoiceDetail,
  InvoiceLineItem as ApiInvoiceLineItem,
  PaymentScheduleDocument,
  InvoiceAddress,
  InvoiceBankDetails,
} from "@/modules/invoices/invoices.api";
import SuccessDialog from "@/components/success-dialog";
import ClientSelector from "@/components/customers/client-selector";

type LineItem = Omit<ApiInvoiceLineItem, "markup" | "tax"> & {
  id: string;
  markup: number;
  markupType: string;
  tax: number;
  taxType: string;
  selectedTax?: string;
  effectiveRate?: number;
  markupAmount?: number;
  taxAmount?: number;
  total?: number;
};

export interface InvoiceAddressFormValues {
  companyName: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface InvoiceBankDetailsFormValues {
  bankName: string;
  accountName: string;
  accountNumber: string;
  routingNumber: string;
  swiftCode: string;
  iban: string;
  branchAddress: string;
  paymentInstructions: string;
}

export interface InvoiceFormValues {
  invoiceNumber: string;
  date: string;
  daysToPay: string;
  poNumber: string;
  groupSections: boolean;
  lineItems: LineItem[];
  markupType: "%" | "$";
  markupValue: string;
  discountType: "%" | "$";
  discountValue: string;
  depositType: "%" | "$";
  depositValue: string;
  paymentScheduleType: "%" | "$";
  paymentSchedulePayments: {
    _id?: string;
    name: string;
    amount: string;
    dueDate?: string;
  }[];
  clientId: string;
  leadId: string;
  clientName: string;
  clientAvatar: string;
  taxes: { name: string; rate: string }[];
  billingAddress: InvoiceAddressFormValues;
  recipientAddress: InvoiceAddressFormValues;
  bankDetails: InvoiceBankDetailsFormValues;
}

const defaultLineItems: InvoiceFormValues["lineItems"] = [
  {
    id: "",
    description: "",
    notes: "",
    rate: 0,
    markup: 0,
    markupType: "percentage",
    quantity: 1,
    tax: 0,
    taxType: "percentage",
    total: 0,
    selectedTax: "",
    images: [],
    items: [],
  },
];

export const defaultBillingAddressFormValues: InvoiceAddressFormValues = {
  companyName: "STEEL BUILDING DEPOT",
  line1: "1851 Madison Ave Suite 300",
  line2: "",
  city: "Council Bluffs",
  state: "IA",
  postalCode: "51503",
  country: "United States",
};

export const defaultRecipientAddressFormValues: InvoiceAddressFormValues = {
  companyName: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "United States",
};

export const defaultBankDetailsFormValues: InvoiceBankDetailsFormValues = {
  bankName: "",
  accountName: "",
  accountNumber: "",
  routingNumber: "",
  swiftCode: "",
  iban: "",
  branchAddress: "",
  paymentInstructions: "",
};

const defaultFormValues: InvoiceFormValues = {
  invoiceNumber: "",
  date: "",
  daysToPay: "",
  poNumber: "",
  groupSections: false,
  markupType: "%",
  markupValue: "",
  discountType: "%",
  discountValue: "",
  depositType: "%",
  depositValue: "",
  paymentScheduleType: "%",
  paymentSchedulePayments: [],
  clientId: "",
  leadId: "",
  clientName: "",
  clientAvatar: "",
  taxes: [],
  lineItems: defaultLineItems,
  billingAddress: defaultBillingAddressFormValues,
  recipientAddress: defaultRecipientAddressFormValues,
  bankDetails: defaultBankDetailsFormValues,
};

function formatDateForInput(value?: string | null) {
  if (!value) return defaultFormValues.date;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toISOString().slice(0, 10);
}

function getCustomerName(customer?: InvoiceDetail["customerId"]) {
  if (!customer || typeof customer !== "object") return "";

  return (
    `${customer.firstName ?? ""} ${customer.lastName ?? ""}`.trim() ||
    customer.email ||
    customer.customerId ||
    ""
  );
}

function getInvoiceClientId(invoice?: InvoiceDetail | null) {
  if (!invoice?.customerId) return "";

  if (typeof invoice.customerId === "string") {
    return invoice.customerId;
  }

  return invoice.customerId._id ?? "";
}

function formatCurrency(value: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function dollarAmountToFormValue(amount?: number | null) {
  if (amount == null || amount === 0) return "";

  return String(amount);
}

function formatAdjustmentDisplay(
  value: string,
  type: "%" | "$",
  baseAmount: number,
) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const numericValue = parseNumericInput(trimmed);
  if (type === "%") {
    const amount = getAdjustmentAmount(trimmed, type, baseAmount);
    if (amount > 0) {
      return `${trimmed}% ($${formatCurrency(amount)})`;
    }
    return `${trimmed}%`;
  }

  return `$${formatCurrency(numericValue)}`;
}

function ensureDepositInSchedulePayments(
  payments: InvoiceFormValues["paymentSchedulePayments"],
  depositValue: string,
): InvoiceFormValues["paymentSchedulePayments"] {
  const trimmedDeposit = depositValue.trim();
  const isDepositRow = (payment: InvoiceFormValues["paymentSchedulePayments"][number], index: number) => {
    return isDepositStageName(payment.name) || (index === 0 && !payment.name?.trim());
  };

  const nonDepositPayments = payments.filter(
    (payment, index) => !isDepositRow(payment, index),
  );

  if (!trimmedDeposit) {
    return nonDepositPayments;
  }

  const existingDeposit = payments.find((payment, index) =>
    isDepositRow(payment, index),
  );

  return [
    {
      name: "Deposit",
      amount: trimmedDeposit,
      dueDate: existingDeposit?.dueDate,
    },
    ...nonDepositPayments,
  ];
}

function formatPaymentScheduleDisplay(
  payments: { name: string; amount: string; dueDate?: string }[],
  type: "%" | "$",
) {
  return payments
    .filter((payment) => payment.name.trim() || payment.amount.trim())
    .map((payment) => {
      const name = payment.name.trim() || "Payment";
      const amount = payment.amount.trim();
      if (!amount) return name;

      if (type === "$") {
        return `${name} $${formatCurrency(parseNumericInput(amount))}`;
      }

      return `${name} ${amount}%`;
    });
}

function paymentScheduleToFormValues(
  schedule?: PaymentScheduleDocument | null,
): Pick<InvoiceFormValues, "paymentScheduleType" | "paymentSchedulePayments"> {
  const { type, payments } = paymentScheduleToDialogValues(schedule);
  if (!payments.length) {
    return {
      paymentScheduleType: defaultFormValues.paymentScheduleType,
      paymentSchedulePayments: defaultFormValues.paymentSchedulePayments,
    };
  }

  return {
    paymentScheduleType: type,
    paymentSchedulePayments: payments,
  };
}

function resolveDepositFormValue(invoice?: InvoiceDetail | null) {
  return dollarAmountToFormValue(invoice?.depositAmount);
}

function invoiceToFormValues(
  invoice?: InvoiceDetail | null,
  paymentSchedule?: PaymentScheduleDocument | null,
): InvoiceFormValues {
  const customer =
    invoice && typeof invoice.customerId === "object"
      ? invoice.customerId
      : null;
  const firstLineItemWithMarkup = invoice?.lineItems?.find(
    (item) => item.markup && item.markup > 0,
  );
  const isPercentMarkup = firstLineItemWithMarkup?.markupType === "percentage";
  const markupValue = isPercentMarkup
    ? String(firstLineItemWithMarkup?.markup)
    : dollarAmountToFormValue(invoice?.markupTotal);
  const markupType = isPercentMarkup
    ? "%"
    : markupValue
      ? "$"
      : defaultFormValues.markupType;

  const discountValue = dollarAmountToFormValue(invoice?.discount);
  const depositValue = resolveDepositFormValue(invoice);
  const scheduleValues = paymentScheduleToFormValues(paymentSchedule);
  const depositType = depositValue ? "$" : defaultFormValues.depositType;

  const taxesList = [...(defaultFormValues.taxes || [])];
  if (invoice?.lineItems) {
    invoice.lineItems.forEach((item) => {
      if (item.tax && item.tax > 0) {
        const rateStr = String(item.tax);
        const name = `Tax ${rateStr}%`;
        if (!taxesList.some((t) => parseFloat(t.rate) === item.tax)) {
          taxesList.push({ name, rate: rateStr });
        }
      }
    });
  }

  const billingAddr = invoice?.billingAddress;
  const recipientAddr = invoice?.recipientAddress;
  const bankDet = invoice?.bankDetails;

  const resolvedBillingAddress: InvoiceAddressFormValues = {
    companyName:
      billingAddr?.companyName || defaultBillingAddressFormValues.companyName,
    line1:
      billingAddr?.line1 ||
      (billingAddr?.lines?.[0] ?? defaultBillingAddressFormValues.line1),
    line2:
      billingAddr?.line2 ||
      (billingAddr?.lines && billingAddr.lines.length > 2
        ? billingAddr.lines[1]
        : ""),
    city: billingAddr?.city || defaultBillingAddressFormValues.city,
    state: billingAddr?.state || defaultBillingAddressFormValues.state,
    postalCode:
      billingAddr?.postalCode || defaultBillingAddressFormValues.postalCode,
    country: billingAddr?.country || defaultBillingAddressFormValues.country,
  };

  const customerName = getCustomerName(customer);

  const resolvedRecipientAddress: InvoiceAddressFormValues = {
    companyName:
      recipientAddr?.companyName ||
      customerName ||
      defaultRecipientAddressFormValues.companyName,
    line1: recipientAddr?.line1 || (recipientAddr?.lines?.[0] ?? ""),
    line2:
      recipientAddr?.line2 ||
      (recipientAddr?.lines && recipientAddr.lines.length > 2
        ? recipientAddr.lines[1]
        : ""),
    city: recipientAddr?.city || "",
    state: recipientAddr?.state || "",
    postalCode: recipientAddr?.postalCode || "",
    country:
      recipientAddr?.country || defaultRecipientAddressFormValues.country,
  };

  const resolvedBankDetails: InvoiceBankDetailsFormValues = {
    bankName: bankDet?.bankName || defaultBankDetailsFormValues.bankName,
    accountName:
      bankDet?.accountName || defaultBankDetailsFormValues.accountName,
    accountNumber: bankDet?.accountNumber || "",
    routingNumber: bankDet?.routingNumber || "",
    swiftCode: bankDet?.swiftCode || "",
    iban: bankDet?.iban || "",
    branchAddress: bankDet?.branchAddress || "",
    paymentInstructions:
      bankDet?.paymentInstructions ||
      defaultBankDetailsFormValues.paymentInstructions,
  };

  return {
    ...defaultFormValues,
    invoiceNumber: invoice?.invoiceNumber ?? defaultFormValues.invoiceNumber,
    date: formatDateForInput(invoice?.date),
    daysToPay:
      invoice?.daysToPay != null
        ? String(invoice.daysToPay)
        : defaultFormValues.daysToPay,
    poNumber: invoice?.poNumber ?? defaultFormValues.poNumber,
    clientId: getInvoiceClientId(invoice),
    leadId: invoice?.leadId ?? defaultFormValues.leadId,
    clientName: getCustomerName(customer) || defaultFormValues.clientName,
    markupType,
    markupValue,
    discountType: discountValue ? "$" : defaultFormValues.discountType,
    discountValue,
    depositType,
    depositValue,
    taxes: taxesList,
    billingAddress: resolvedBillingAddress,
    recipientAddress: resolvedRecipientAddress,
    bankDetails: resolvedBankDetails,
    ...scheduleValues,
    paymentSchedulePayments: ensureDepositInSchedulePayments(
      scheduleValues.paymentSchedulePayments,
      depositValue,
    ),
    lineItems:
      invoice?.lineItems?.length && invoice.lineItems.length > 0
        ? invoice.lineItems.map((item, index) => {
            const taxVal = item.tax ?? 0;
            const matchingTax = taxesList.find(
              (t: { name: string; rate: string }) =>
                parseFloat(t.rate) === taxVal,
            );
            const rateVal = item.rate ?? 0;
            const qtyVal = item.quantity ?? 1;
            const markupPercent =
              item.markup ||
              (markupType === "%" ? parseFloat(markupValue) || 0 : 0);
            const markupAmt =
              item.markupAmount ?? rateVal * (markupPercent / 100) * qtyVal;
            const effRate =
              item.effectiveRate ?? rateVal * (1 + markupPercent / 100);
            const taxAmt = item.taxAmount ?? effRate * qtyVal * (taxVal / 100);
            const itemTotal = effRate * qtyVal;
            return {
              id: item._id ?? item.id ?? `${invoice._id ?? "invoice"}-${index}`,
              description: item.description ?? "",
              notes: item.notes ?? "",
              rate: rateVal,
              markup: markupPercent,
              markupType: item.markupType ?? "percentage",
              quantity: qtyVal,
              tax: taxVal,
              taxType: item.taxType ?? "percentage",
              effectiveRate: effRate,
              markupAmount: markupAmt,
              taxAmount: taxAmt,
              total: itemTotal,
              selectedTax: matchingTax ? matchingTax.name : "",
              images: item.images ?? item.photos ?? [],
              items: item.items ?? [],
            };
          })
        : defaultLineItems,
  };
}

function parseLocationToAddress(location?: string): {
  line1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
} {
  if (!location || location === "N/A" || location === "—" || location === "-") {
    return {};
  }
  const parts = location
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 1) {
    return { line1: parts[0] };
  }
  if (parts.length === 2) {
    const [city, stateZip] = parts;
    const szParts = stateZip.split(/\s+/).filter(Boolean);
    const state = szParts[0] || "";
    const postalCode = szParts.slice(1).join(" ") || "";
    return { city, state, postalCode };
  }
  if (parts.length >= 3) {
    const line1 = parts.slice(0, parts.length - 2).join(", ");
    const city = parts[parts.length - 2];
    const stateZip = parts[parts.length - 1];
    const szParts = stateZip.split(/\s+/).filter(Boolean);
    const state = szParts[0] || "";
    const postalCode = szParts.slice(1).join(" ") || "";
    return { line1, city, state, postalCode };
  }
  return { line1: location };
}

function parseNumericInput(value: string, fallback = 0) {
  const parsed = Number.parseFloat(value);

  return Number.isFinite(parsed) ? parsed : fallback;
}

function getAdjustmentAmount(
  value: string,
  type: "%" | "$",
  baseAmount: number,
) {
  const numericValue = parseNumericInput(value);

  if (!numericValue) {
    return 0;
  }

  return type === "%" ? (baseAmount * numericValue) / 100 : numericValue;
}

function getScheduleAllocatedTotal(
  payments: InvoiceFormValues["paymentSchedulePayments"],
) {
  return payments
    .filter((payment) => !isDepositStageName(payment.name))
    .reduce((sum, payment) => sum + parseNumericInput(payment.amount), 0);
}

type InvoiceFormProps = {
  invoice?: InvoiceDetail | null;
  paymentSchedule?: PaymentScheduleDocument | null;
};

export default function InvoiceForm({
  invoice,
  paymentSchedule,
}: InvoiceFormProps) {
  const navigate = useNavigate();
  const createInvoiceMutation = useCreateInvoiceMutation();
  const editInvoiceMutation = useEditInvoiceMutation();
  const createPaymentScheduleMutation = useCreatePaymentScheduleMutation();
  const updatePaymentScheduleMutation = useUpdatePaymentScheduleMutation();
  const isEdit = Boolean(invoice && invoice._id);
  const isSummaryReadOnly =
    isEdit && Boolean(invoice?.status) && invoice?.status !== "draft";
  const [successOpen, setSuccessOpen] = useState(false);
  const [createdInvoiceId, setCreatedInvoiceId] = useState<string | null>(null);
  const [paymentScheduleId, setPaymentScheduleId] = useState<string | null>(
    paymentSchedule?._id ?? invoice?.paymentScheduleId ?? null,
  );
  const lastAppliedLeadScheduleIdRef = useRef<string | null>(null);
  const lastAppliedLeadTaxIdRef = useRef<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    reset,
    setError,
    formState: { errors },
  } = useForm<InvoiceFormValues>({
    defaultValues: defaultFormValues,
  });

  const [selectedBrand, setSelectedBrand] = useState<"SBD" | "SM" | undefined>(
    undefined,
  );
  const [hasManualBrandSelection, setHasManualBrandSelection] = useState(false);

  const formValues = useWatch({ control }) as Partial<InvoiceFormValues>;
  const leadIdForSchedule = formValues?.leadId ?? defaultFormValues.leadId;
  const billingDefaultsQuery = useInvoiceBillingDefaultsQuery(
    leadIdForSchedule || undefined,
    !isEdit ? selectedBrand : undefined,
  );

  const companyBrand: "SBD" | "SM" = isEdit
    ? selectedBrand ?? (invoice?.companyBrand === "SM" ? "SM" : "SBD")
    : selectedBrand ??
      (billingDefaultsQuery.data?.companyBrand === "SM" ? "SM" : "SBD");

  useEffect(() => {
    if (
      !isEdit &&
      !hasManualBrandSelection &&
      billingDefaultsQuery.data?.companyBrand
    ) {
      setSelectedBrand(billingDefaultsQuery.data.companyBrand);
    }
  }, [isEdit, hasManualBrandSelection, billingDefaultsQuery.data?.companyBrand]);
  const leadScheduleQuery = usePaymentScheduleByLeadQuery(
    leadIdForSchedule || undefined,
    Boolean(leadIdForSchedule) && !isSummaryReadOnly,
  );
  const latestApprovedTaxQuery = useLatestApprovedTaxByLeadQuery(
    leadIdForSchedule || undefined,
    Boolean(leadIdForSchedule) && !isSummaryReadOnly,
  );

  useEffect(() => {
    reset(invoiceToFormValues(invoice, paymentSchedule));
    if (invoice?.companyBrand) {
      setSelectedBrand(invoice.companyBrand === "SM" ? "SM" : "SBD");
    }
    setPaymentScheduleId(
      paymentSchedule?._id ?? invoice?.paymentScheduleId ?? null,
    );
    lastAppliedLeadScheduleIdRef.current = invoice?.leadId ?? null;
    lastAppliedLeadTaxIdRef.current = invoice?.leadId ?? null;
  }, [invoice, paymentSchedule, reset]);

  useEffect(() => {
    if (!isEdit && billingDefaultsQuery.data) {
      const def = billingDefaultsQuery.data;
      if (def.billingAddress) {
        setValue(
          "billingAddress.companyName",
          def.billingAddress.companyName ||
            defaultBillingAddressFormValues.companyName,
        );
        setValue(
          "billingAddress.line1",
          def.billingAddress.line1 || defaultBillingAddressFormValues.line1,
        );
        setValue("billingAddress.line2", def.billingAddress.line2 || "");
        setValue(
          "billingAddress.city",
          def.billingAddress.city || defaultBillingAddressFormValues.city,
        );
        setValue(
          "billingAddress.state",
          def.billingAddress.state || defaultBillingAddressFormValues.state,
        );
        setValue(
          "billingAddress.postalCode",
          def.billingAddress.postalCode ||
            defaultBillingAddressFormValues.postalCode,
        );
        setValue(
          "billingAddress.country",
          def.billingAddress.country || defaultBillingAddressFormValues.country,
        );
      }
      if (def.bankDetails) {
        setValue(
          "bankDetails.bankName",
          def.bankDetails.bankName || defaultBankDetailsFormValues.bankName,
        );
        setValue(
          "bankDetails.accountName",
          def.bankDetails.accountName ||
            defaultBankDetailsFormValues.accountName,
        );
        setValue(
          "bankDetails.accountNumber",
          def.bankDetails.accountNumber || "",
        );
        setValue(
          "bankDetails.routingNumber",
          def.bankDetails.routingNumber || "",
        );
        setValue("bankDetails.swiftCode", def.bankDetails.swiftCode || "");
        setValue("bankDetails.iban", def.bankDetails.iban || "");
        setValue(
          "bankDetails.branchAddress",
          def.bankDetails.branchAddress || "",
        );
        setValue(
          "bankDetails.paymentInstructions",
          def.bankDetails.paymentInstructions ||
            defaultBankDetailsFormValues.paymentInstructions,
        );
      }
      if (def.recipientAddress) {
        if (def.recipientAddress.companyName) {
          setValue(
            "recipientAddress.companyName",
            def.recipientAddress.companyName,
          );
        }
        if (def.recipientAddress.line1) {
          setValue("recipientAddress.line1", def.recipientAddress.line1);
        }
        if (def.recipientAddress.line2) {
          setValue("recipientAddress.line2", def.recipientAddress.line2);
        }
        if (def.recipientAddress.city) {
          setValue("recipientAddress.city", def.recipientAddress.city);
        }
        if (def.recipientAddress.state) {
          setValue("recipientAddress.state", def.recipientAddress.state);
        }
        if (def.recipientAddress.postalCode) {
          setValue(
            "recipientAddress.postalCode",
            def.recipientAddress.postalCode,
          );
        }
        if (def.recipientAddress.country) {
          setValue("recipientAddress.country", def.recipientAddress.country);
        }
      }
    }
  }, [billingDefaultsQuery.data, isEdit, setValue]);

  useEffect(() => {
    if (!leadIdForSchedule) {
      lastAppliedLeadTaxIdRef.current = null;
      return;
    }

    if (!latestApprovedTaxQuery.isSuccess) {
      return;
    }

    if (lastAppliedLeadTaxIdRef.current === leadIdForSchedule) {
      return;
    }

    lastAppliedLeadTaxIdRef.current = leadIdForSchedule;

    const taxData = latestApprovedTaxQuery.data;
    if (!taxData) {
      return;
    }

    // Apply base amount without markup to lineItems.0.rate
    const baseRate =
      taxData.amountWithoutMarkup ?? taxData.subtotalWithoutMarkup ?? 0;

    setValue("lineItems.0.rate", baseRate);
    setValue("lineItems.0.quantity", getValues("lineItems.0.quantity") || 1);
    if (!getValues("lineItems.0.description")) {
      setValue(
        "lineItems.0.description",
        taxData.quoteNumber
          ? `Quotation ${taxData.quoteNumber}`
          : "Project Quote",
      );
    }

    // Apply markup directly
    const markupAmount = taxData.markup ?? 0;
    setValue("markupType", "$");
    setValue("markupValue", markupAmount > 0 ? String(markupAmount) : "");
    setValue("lineItems.0.markup", markupAmount);
    setValue("lineItems.0.markupType", "amount");
    setValue("lineItems.0.markupAmount", markupAmount);
    const effectiveRate = baseRate + markupAmount;
    setValue("lineItems.0.effectiveRate", effectiveRate);
    setValue(
      "lineItems.0.total",
      baseRate * (getValues("lineItems.0.quantity") || 1),
    );

    // Apply tax and tax rate directly
    const taxRate = taxData.taxRate ?? 0;
    const taxAmount = taxData.tax ?? 0;

    if (taxRate > 0 || taxAmount > 0) {
      const currentTaxes = (getValues("taxes") ||
        []) as InvoiceFormValues["taxes"];
      const rateStr = String(taxRate);
      let matchingTax = currentTaxes.find(
        (t) => parseFloat(t.rate) === taxRate,
      );

      if (!matchingTax && taxRate > 0) {
        const name = `Tax ${rateStr}%`;
        matchingTax = { name, rate: rateStr };
        setValue("taxes", [...currentTaxes, matchingTax]);
      } else if (!matchingTax) {
        matchingTax = { name: "Tax", rate: "0" };
        setValue("taxes", [...currentTaxes, matchingTax]);
      }

      setValue("lineItems.0.selectedTax", matchingTax.name);
      setValue("lineItems.0.tax", taxRate);
      setValue("lineItems.0.taxType", "percentage");
      if (taxAmount != null) {
        setValue("lineItems.0.taxAmount", taxAmount);
      }
    } else {
      setValue("lineItems.0.selectedTax", "");
      setValue("lineItems.0.tax", 0);
      setValue("lineItems.0.taxType", "percentage");
      setValue("lineItems.0.taxAmount", 0);
    }
  }, [
    leadIdForSchedule,
    latestApprovedTaxQuery.isSuccess,
    latestApprovedTaxQuery.data,
    setValue,
    getValues,
  ]);

  useEffect(() => {
    if (!leadIdForSchedule) {
      lastAppliedLeadScheduleIdRef.current = null;
      if (!isEdit) {
        setPaymentScheduleId(null);
        setValue(
          "paymentSchedulePayments",
          ensureDepositInSchedulePayments([], getValues("depositValue")),
        );
      }
      return;
    }

    if (!leadScheduleQuery.isSuccess) {
      return;
    }

    if (lastAppliedLeadScheduleIdRef.current === leadIdForSchedule) {
      return;
    }

    lastAppliedLeadScheduleIdRef.current = leadIdForSchedule;

    const schedule = leadScheduleQuery.data?.schedule ?? null;
    const depositFromSchedule = getDepositFromScheduleStages(schedule?.stages);
    const currentDepositValue = getValues("depositValue");

    if (!schedule) {
      setPaymentScheduleId(null);
      setValue(
        "paymentSchedulePayments",
        ensureDepositInSchedulePayments([], currentDepositValue),
      );
      return;
    }

    const scheduleValues = paymentScheduleToFormValues(schedule);
    const depositValue =
      depositFromSchedule?.depositValue ?? currentDepositValue;

    if (depositFromSchedule) {
      setValue("depositType", depositFromSchedule.depositType);
      setValue("depositValue", depositFromSchedule.depositValue);
    }

    setPaymentScheduleId(schedule._id);
    setValue("paymentScheduleType", scheduleValues.paymentScheduleType);
    setValue(
      "paymentSchedulePayments",
      ensureDepositInSchedulePayments(
        scheduleValues.paymentSchedulePayments,
        depositValue,
      ),
    );
  }, [
    isEdit,
    leadIdForSchedule,
    leadScheduleQuery.isSuccess,
    leadScheduleQuery.data,
    setValue,
    getValues,
  ]);

  const { fields, remove } = useFieldArray({
    control,
    name: "lineItems",
    keyName: "fieldId",
  });

  const watchedLineItems = useWatch({ control, name: "lineItems" });
  const watchLineItems = (watchedLineItems ?? formValues.lineItems ??
    defaultFormValues.lineItems) as InvoiceFormValues["lineItems"];
  const invoiceNumber =
    formValues?.invoiceNumber ?? defaultFormValues.invoiceNumber;
  const markupType = formValues?.markupType ?? defaultFormValues.markupType;
  const markupValue = formValues?.markupValue ?? defaultFormValues.markupValue;
  const discountType =
    formValues?.discountType ?? defaultFormValues.discountType;
  const discountValue =
    formValues?.discountValue ?? defaultFormValues.discountValue;
  const depositType = formValues?.depositType ?? defaultFormValues.depositType;
  const depositValue =
    formValues?.depositValue ?? defaultFormValues.depositValue;
  const paymentScheduleType =
    formValues?.paymentScheduleType ?? defaultFormValues.paymentScheduleType;
  const paymentSchedulePayments = (formValues.paymentSchedulePayments ??
    defaultFormValues.paymentSchedulePayments) as InvoiceFormValues["paymentSchedulePayments"];
  const schedulePaymentsWithDeposit = ensureDepositInSchedulePayments(
    paymentSchedulePayments,
    depositValue,
  );
  const hasNonDepositSchedulePayments = schedulePaymentsWithDeposit.some(
    (payment) => !isDepositStageName(payment.name),
  );
  // const clientId = formValues?.clientId ?? defaultFormValues.clientId;
  const leadId = formValues?.leadId ?? defaultFormValues.leadId;
  // const clientName = formValues?.clientName ?? defaultFormValues.clientName;
  const taxes = (formValues.taxes ??
    defaultFormValues.taxes) as InvoiceFormValues["taxes"];
  const billingAddress = (formValues?.billingAddress ??
    defaultBillingAddressFormValues) as InvoiceAddressFormValues;
  const recipientAddress = (formValues?.recipientAddress ??
    defaultRecipientAddressFormValues) as InvoiceAddressFormValues;
  const bankDetails = (formValues?.bankDetails ??
    defaultBankDetailsFormValues) as InvoiceBankDetailsFormValues;

  // const [notesOpen, setNotesOpen] = useState<Record<string, boolean>>({});

  // const toggleNotes = (id: string) => {
  //   setNotesOpen((p) => ({ ...p, [id]: !p[id] }));
  // };

  // const addLineItem = () => {
  //   append({
  //     id: Date.now().toString(),
  //     description: "",
  //     notes: "",
  //     rate: 0,
  //     markup: 0,
  //     markupType: "percentage",
  //     quantity: 1,
  //     tax: 0,
  //     taxType: "percentage",
  //     total: 0,
  //     selectedTax: "",
  //     images: [],
  //     items: [],
  //   });
  // };

  // const removeImage = (index: number, imageIndex: number) => {
  //   const items = getValues("lineItems") || [];
  //   const images = items[index]?.images || [];
  //   const newImages = images.filter((_, i) => i !== imageIndex);
  //   setValue(`lineItems.${index}.images`, newImages);
  // };

  const calculateSubtotal = () => {
    const items = watchLineItems || [];
    return items.reduce((sum, item) => {
      const rate = parseFloat(String(item.rate ?? 0)) || 0;
      const quantity = parseFloat(String(item.quantity ?? 1)) || 0;
      return sum + rate * quantity;
    }, 0);
  };

  const calculateTax = () => {
    const markupPercent = markupType === "%" ? parseFloat(markupValue) || 0 : 0;
    const markupFixed = markupType === "$" ? parseFloat(markupValue) || 0 : 0;
    const items = watchLineItems || [];
    const available = taxes || [];

    return items.reduce((sum, item, idx) => {
      const selectedName = item.selectedTax;
      const t = available.find((a) => a.name === selectedName);
      const taxRate = t ? parseFloat(t.rate || "0") : 0;

      if (
        typeof item.taxAmount === "number" &&
        !Number.isNaN(item.taxAmount) &&
        item.taxAmount > 0 &&
        (item.tax === taxRate || taxRate === 0)
      ) {
        return sum + item.taxAmount;
      }

      if (!t || taxRate === 0) return sum;

      const rate = parseFloat(String(item.rate || 0)) || 0;
      const quantity = parseFloat(String(item.quantity || 1)) || 0;
      const itemMarkup =
        markupType === "%"
          ? rate * (markupPercent / 100) * quantity
          : idx === 0
            ? markupFixed
            : 0;
      const effectiveRate =
        quantity > 0 ? (rate * quantity + itemMarkup) / quantity : rate;
      const total = effectiveRate * quantity;

      return sum + total * (taxRate / 100);
    }, 0);
  };

  const rawSubtotal = calculateSubtotal();
  const markupAmount = getAdjustmentAmount(
    markupValue,
    markupType,
    rawSubtotal,
  );
  const subtotalWithMarkup = rawSubtotal + markupAmount;

  const calculateTotal = () => {
    const discount = getAdjustmentAmount(
      discountValue,
      discountType,
      subtotalWithMarkup,
    );
    const tax = calculateTax();

    const computed = Math.max(0, subtotalWithMarkup - discount + tax);
    if (computed > 0) return computed;
    if (typeof invoice?.totalAmount === "number" && invoice.totalAmount > 0) {
      return invoice.totalAmount;
    }
    return 0;
  };

  const invoiceTotal = calculateTotal();
  const scheduleAllocatedTotal = getScheduleAllocatedTotal(
    schedulePaymentsWithDeposit,
  );

  const syncDepositToSchedule = (type: "%" | "$", value: string) => {
    setValue("depositType", type);
    setValue("depositValue", value);
    if (!hasNonDepositSchedulePayments) {
      setValue("paymentScheduleType", type);
    }
    setValue(
      "paymentSchedulePayments",
      ensureDepositInSchedulePayments(paymentSchedulePayments, value),
    );
  };

  const clearDepositFromSchedule = () => {
    setValue("depositValue", "");
    setValue(
      "paymentSchedulePayments",
      ensureDepositInSchedulePayments(paymentSchedulePayments, ""),
    );
  };

  const applyPaymentScheduleToForm = (payload: {
    scheduleId: string;
    type: "%" | "$";
    payments: InvoiceFormValues["paymentSchedulePayments"];
    depositType?: "%" | "$";
    depositValue?: string;
  }) => {
    const resolvedDepositValue = payload.depositValue ?? depositValue;

    if (payload.depositType !== undefined) {
      setValue("depositType", payload.depositType);
    }
    if (payload.depositValue !== undefined) {
      setValue("depositValue", payload.depositValue);
    }

    setPaymentScheduleId(payload.scheduleId);
    setValue("paymentScheduleType", payload.type);
    setValue(
      "paymentSchedulePayments",
      ensureDepositInSchedulePayments(payload.payments, resolvedDepositValue),
    );
  };

  const handlePaymentScheduleDone = (
    payload: Parameters<typeof applyPaymentScheduleToForm>[0],
  ) => {
    applyPaymentScheduleToForm(payload);
  };

  const onSubmit = async (data: InvoiceFormValues) => {
    const isEdit = Boolean(invoice && invoice._id);

    if (!leadId) {
      setError("root", {
        type: "manual",
        message: "Client and project are required before saving the invoice.",
      });
      return;
    }

    const markupPercent =
      data.markupType === "%" ? parseNumericInput(data.markupValue) : 0;
    const markupFixed =
      data.markupType === "$" ? parseNumericInput(data.markupValue) : 0;

    let subtotalWithoutMarkup = 0;
    let markupTotal = 0;
    let taxTotal = 0;

    const lineItemsPayload = (data.lineItems || []).map((item, idx) => {
      const rate = parseNumericInput(String(item.rate ?? 0));
      const quantity = parseNumericInput(String(item.quantity ?? 1));

      const itemMarkupAmount =
        data.markupType === "%"
          ? rate * (markupPercent / 100) * quantity
          : idx === 0
            ? markupFixed
            : 0;
      const effectiveRate =
        quantity > 0 ? (rate * quantity + itemMarkupAmount) / quantity : rate;
      const itemTotal = effectiveRate * quantity;

      const matchingTax = (data.taxes || []).find(
        (t) => t.name === item.selectedTax,
      );
      const taxPercent = matchingTax ? parseNumericInput(matchingTax.rate) : 0;
      const itemTaxAmount =
        typeof item.taxAmount === "number" &&
        item.taxAmount > 0 &&
        (item.tax === taxPercent || taxPercent === 0)
          ? item.taxAmount
          : itemTotal * (taxPercent / 100);

      subtotalWithoutMarkup += rate * quantity;
      markupTotal += itemMarkupAmount;
      taxTotal += itemTaxAmount;

      return {
        description: item.description?.trim() || "",
        notes: item.notes?.trim() || "",
        images: item.images ?? [],
        items: item.items ?? [],
        rate,
        markup: data.markupType === "%" ? markupPercent : itemMarkupAmount,
        markupType: (data.markupType === "%" ? "percentage" : "amount") as
          | "percentage"
          | "amount",
        quantity,
        tax: taxPercent,
        taxType: "percentage" as const,
        effectiveRate,
        markupAmount: itemMarkupAmount,
        taxAmount: itemTaxAmount,
        total: itemTotal,
      };
    });

    const subtotal = subtotalWithoutMarkup + markupTotal;
    const discount = getAdjustmentAmount(
      data.discountValue,
      data.discountType,
      subtotal,
    );
    const totalAmount = Math.max(0, subtotal - discount + taxTotal);
    const depositAmount = getAdjustmentAmount(
      data.depositValue,
      data.depositType,
      totalAmount,
    );

    const parsedDaysToPay = Number.parseInt(data.daysToPay, 10);

    let finalPaymentScheduleId = paymentScheduleId;
    const cleanedPayments = (data.paymentSchedulePayments || [])
      .map((payment) => ({
        _id: payment._id,
        name: (payment.name || "").trim(),
        amount: (payment.amount || "").trim(),
        dueDate: payment.dueDate,
      }))
      .filter((payment) => payment.name && payment.amount);

    if (cleanedPayments.length > 0) {
      const stages = cleanedPayments.map((payment) => ({
        ...(payment._id && String(payment._id).length > 5
          ? { _id: String(payment._id) }
          : {}),
        stageName: payment.name,
        amount: parseFloat(payment.amount),
        amountType: (isDepositStageName(payment.name)
          ? data.depositType === "%"
            ? "percentage"
            : "fixed"
          : data.paymentScheduleType === "%"
            ? "percentage"
            : "fixed") as "percentage" | "fixed",
        dueDate: payment.dueDate
          ? new Date(payment.dueDate).toISOString()
          : undefined,
      }));

      try {
        if (finalPaymentScheduleId) {
          const scheduleRes = await updatePaymentScheduleMutation.mutateAsync({
            leadId,
            payload: {
              totalAmount,
              stages,
            },
          });
          if (scheduleRes.data?.schedule?._id) {
            finalPaymentScheduleId = scheduleRes.data.schedule._id;
          }
        } else {
          const scheduleRes = await createPaymentScheduleMutation.mutateAsync({
            leadId,
            totalAmount,
            stages,
          });
          if (scheduleRes.data?.schedule?._id) {
            finalPaymentScheduleId = scheduleRes.data.schedule._id;
          }
        }
      } catch (scheduleErr) {
        console.error("Failed to save/update payment schedule:", scheduleErr);
        setError("root", {
          type: "manual",
          message: `Failed to save payment schedule: ${getApiErrorMessage(scheduleErr)}`,
        });
        return;
      }
    }

    const buildAddressLines = (addr: InvoiceAddressFormValues) => {
      const lines: string[] = [];
      if (addr.line1?.trim()) lines.push(addr.line1.trim());
      if (addr.line2?.trim()) lines.push(addr.line2.trim());
      const cityStateZip = [
        addr.city?.trim(),
        [addr.state?.trim(), addr.postalCode?.trim()].filter(Boolean).join(" "),
      ]
        .filter(Boolean)
        .join(", ");
      if (cityStateZip) lines.push(cityStateZip);
      if (addr.country?.trim()) lines.push(addr.country.trim());
      return lines;
    };

    const billingAddressPayload: InvoiceAddress = {
      companyName: data.billingAddress?.companyName?.trim() || undefined,
      line1: data.billingAddress?.line1?.trim() || undefined,
      line2: data.billingAddress?.line2?.trim() || undefined,
      city: data.billingAddress?.city?.trim() || undefined,
      state: data.billingAddress?.state?.trim() || undefined,
      postalCode: data.billingAddress?.postalCode?.trim() || undefined,
      country: data.billingAddress?.country?.trim() || undefined,
      lines: data.billingAddress
        ? buildAddressLines(data.billingAddress)
        : undefined,
    };

    const recipientAddressPayload: InvoiceAddress = {
      companyName: data.recipientAddress?.companyName?.trim() || undefined,
      line1: data.recipientAddress?.line1?.trim() || undefined,
      line2: data.recipientAddress?.line2?.trim() || undefined,
      city: data.recipientAddress?.city?.trim() || undefined,
      state: data.recipientAddress?.state?.trim() || undefined,
      postalCode: data.recipientAddress?.postalCode?.trim() || undefined,
      country: data.recipientAddress?.country?.trim() || undefined,
      lines: data.recipientAddress
        ? buildAddressLines(data.recipientAddress)
        : undefined,
    };

    const bankDetailsPayload: InvoiceBankDetails = {
      bankName: data.bankDetails?.bankName?.trim() || undefined,
      accountName: data.bankDetails?.accountName?.trim() || undefined,
      accountNumber: data.bankDetails?.accountNumber?.trim() || undefined,
      routingNumber: data.bankDetails?.routingNumber?.trim() || undefined,
      swiftCode: data.bankDetails?.swiftCode?.trim() || undefined,
      iban: data.bankDetails?.iban?.trim() || undefined,
      branchAddress: data.bankDetails?.branchAddress?.trim() || undefined,
      paymentInstructions:
        data.bankDetails?.paymentInstructions?.trim() || undefined,
    };

    const payload = {
      date: data.date || undefined,
      daysToPay: Number.isFinite(parsedDaysToPay) ? parsedDaysToPay : undefined,
      lineItems: lineItemsPayload,
      subtotal,
      markupTotal,
      tax: taxTotal,
      discount,
      depositAmount,
      totalAmount,
      billingAddress: billingAddressPayload,
      recipientAddress: recipientAddressPayload,
      bankDetails: bankDetailsPayload,
      companyBrand,
      ...(finalPaymentScheduleId
        ? { paymentScheduleId: finalPaymentScheduleId }
        : {}),
    };

    try {
      if (isEdit) {
        const invoiceId = invoice!._id;
        const response = await editInvoiceMutation.mutateAsync({
          invoiceId,
          payload,
        });

        const updatedInvoice = response.data.invoice;
        if (updatedInvoice?._id) {
          setCreatedInvoiceId(updatedInvoice._id);
          setSuccessOpen(true);
        }
      } else {
        const response = await createInvoiceMutation.mutateAsync({
          leadId,
          payload,
        });

        const createdInvoice = response.data.invoice;
        if (createdInvoice?._id) {
          setCreatedInvoiceId(createdInvoice._id);
          setSuccessOpen(true);
        }
      }
    } catch (error) {
      setError("root", {
        type: "manual",
        message: getApiErrorMessage(error),
      });
    }
  };

  return (
    <div className="md:px-5 px-2 md:pt-5 pb-10 space-y-6 min-w-xs">
      <input type="hidden" {...register("markupType")} />
      <input type="hidden" {...register("markupValue")} />
      <input type="hidden" {...register("discountType")} />
      <input type="hidden" {...register("discountValue")} />
      <input type="hidden" {...register("depositType")} />
      <input type="hidden" {...register("depositValue")} />
      <SuccessDialog
        open={successOpen}
        onClose={() => {
          setSuccessOpen(false);
          if (createdInvoiceId) navigate(`/invoice/${createdInvoiceId}`);
        }}
        title={
          isEdit
            ? "Invoice updated (Requires Approval)"
            : "Invoice created (Submitted for Approval)"
        }
        okLabel="View invoice"
      />
      {/* Header */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {isEdit ? `Invoice#${invoiceNumber}` : "New Invoice"}
          </h1>
          {isEdit &&
            invoice?.revision !== undefined &&
            invoice?.revision !== null && (
              <p className="text-xs text-gray-500 mt-1">
                Current Revision:{" "}
                <span className="font-semibold">v{invoice.revision}</span>{" "}
                (Saving will create v{invoice.revision + 1})
              </p>
            )}
        </div>
        <div className="flex flex-wrap items-center gap-3 ml-auto">
          {(() => {
            const isPaid =
              isEdit && invoice?.status?.toLowerCase() === "paid";
            return (
              <div
                className="inline-flex items-center rounded-md border border-gray-200 bg-gray-100 p-0.5"
                title={
                  isPaid
                    ? "Paid invoices can't change company"
                    : "Switch invoice company brand"
                }
              >
                {(
                  [
                    { value: "SBD", label: "Steel Building Depot" },
                    { value: "SM", label: "Storage Materials" },
                  ] as const
                ).map((option) => {
                  const isActive = companyBrand === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={
                        isPaid ||
                        isSummaryReadOnly ||
                        editInvoiceMutation.isPending
                      }
                      onClick={async () => {
                        if (companyBrand === option.value || isPaid) return;
                        if (isEdit && invoice?._id) {
                          try {
                            await editInvoiceMutation.mutateAsync({
                              invoiceId: invoice._id,
                              payload: { companyBrand: option.value },
                            });
                            setHasManualBrandSelection(true);
                            setSelectedBrand(option.value);
                            setValue(
                              "billingAddress.companyName",
                              option.value === "SM"
                                ? "STORAGE MATERIALS"
                                : "STEEL BUILDING DEPOT",
                            );
                            toast.success(
                              `Switched invoice to ${option.label}`,
                            );
                          } catch (err) {
                            toast.error(getApiErrorMessage(err));
                          }
                        } else {
                          setHasManualBrandSelection(true);
                          setSelectedBrand(option.value);
                        }
                      }}
                      className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        isActive
                          ? "bg-white text-gray-900 shadow-xs"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            );
          })()}
          {isEdit && (
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
              className="bg-white hover:bg-gray-50 text-gray-700 border-gray-200"
            >
              Cancel
            </Button>
          )}
          <Button
            onClick={handleSubmit(onSubmit)}
            disabled={
              createInvoiceMutation.isPending || editInvoiceMutation.isPending
            }
            className="bg-[#2563EB] hover:bg-blue-700 text-white px-6"
          >
            Save
          </Button>
        </div>
      </header>

      {/* Revision Notice for Edited Invoices */}
      {isEdit && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-800 max-w-7xl mx-auto flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            <strong>Revision Note: </strong>
            Saving edits will increment this invoice to revision{" "}
            <strong>v{(invoice?.revision ?? 1) + 1}</strong> and reset approval
            status to draft, requiring re-submission for admin approval.
          </span>
        </div>
      )}

      {errors.root?.message && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 max-w-7xl mx-auto">
          {errors.root.message}
        </div>
      )}

      <div className="bg-white rounded-md p-4 sm:p-8 lg:p-10 shadow-sm mx-auto max-w-7xl">
        {/* Top Section: Client Info & Invoice Details */}
        <div className="flex flex-col lg:flex-row justify-between gap-10 mb-12">
          {/* Left: Organization Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex items-center shrink-0">
                {billingDefaultsQuery.data?.company?.logoUrl ? (
                  <img
                    src={billingDefaultsQuery.data.company.logoUrl}
                    alt={billingAddress.companyName || "Company Logo"}
                    className="h-10 max-w-56 object-contain object-left"
                  />
                ) : companyBrand === "SM" ? (
                  <div className="flex flex-col">
                    <span className="text-lg font-black tracking-tight text-[#04296B] uppercase leading-none">
                      Storage Materials
                    </span>
                    <span className="text-[10px] font-semibold tracking-widest text-gray-500 uppercase mt-0.5">
                      Steel Investments LLC
                    </span>
                  </div>
                ) : (
                  <img
                    src={steelLogo}
                    alt="Steel Building Depot Logo"
                    className="h-10 max-w-56 object-contain object-left"
                  />
                )}
              </div>
            </div>

            <div className="text-base font-bold text-gray-900 tracking-tight">
              {billingAddress.companyName ||
                (companyBrand === "SM"
                  ? "STORAGE MATERIALS"
                  : "STEEL BUILDING DEPOT")}
            </div>

            <div className="text-sm text-gray-600 leading-relaxed space-y-0.5">
              {billingAddress.line1 ? (
                <div>{billingAddress.line1}</div>
              ) : (
                <div>1851 Madison Ave Suite 300</div>
              )}
              {billingAddress.line2 && <div>{billingAddress.line2}</div>}
              {billingAddress.city ||
              billingAddress.state ||
              billingAddress.postalCode ? (
                <div>
                  {[
                    billingAddress.city,
                    [billingAddress.state, billingAddress.postalCode]
                      .filter(Boolean)
                      .join(" "),
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </div>
              ) : (
                <div>Council Bluffs, IA 51503</div>
              )}
              {billingAddress.country ? (
                <div>{billingAddress.country}</div>
              ) : (
                <div>United States</div>
              )}
              <div>
                {billingDefaultsQuery.data?.company?.email ||
                  (companyBrand === "SM"
                    ? "travis@storagematerials.com"
                    : "info@steelbuildingdepot.com")}
              </div>
              <div>
                {billingDefaultsQuery.data?.company?.website ||
                  (companyBrand === "SM"
                    ? "www.storagematerials.com"
                    : "www.steelbuildingdepot.com")}
              </div>
            </div>

            {!isSummaryReadOnly && (
              <EditAddressDialog
                initialValues={billingAddress}
                title="Edit Address"
                description="Update the seller address details for this invoice."
                onDone={(newAddr) => {
                  setValue("billingAddress", newAddr, { shouldDirty: true });
                }}
              >
                <button
                  type="button"
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer block pt-1 text-left"
                >
                  Edit address
                </button>
              </EditAddressDialog>
            )}
          </div>

          {/* Right: Invoice Meta & Client Add */}
          <div className="flex-1 max-w-2xl flex flex-col gap-6">
            <div className="flex flex-col items-end gap-4">
              {/* <AddClientDialog
                initialSelected={clientId || null}
                onDone={(client) => {
                  if (!client) {
                    setValue("clientId", "");
                    setValue("clientName", "");
                    return;
                  }

                  setValue("clientId", client.id);
                  setValue("clientName", client.name);
                }}
              > */}
              {/* {clientName ? (
                  <div className="flex items-center gap-3">
                    <div className="text-sm font-medium text-gray-900">
                      {clientName}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setValue("clientId", "");
                        setValue("clientName", "");
                      }}
                      className="text-gray-500 hover:text-red-500 ml-2"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    className="border-blue-200 text-blue-600 hover:bg-blue-50 w-fit sm:w-auto h-12 px-8 flex items-center gap-2 rounded-md"
                  >
                    <UserPlus className="w-4 h-4" />
                    ADD CLIENT
                  </Button>
                )} */}
              {/* </AddClientDialog> */}

              {/* <CustomerProjectSelector
                customerId={clientId}
                value={leadId}
                disabled={!clientId || isSummaryReadOnly}
                onValueChange={(project) => {
                  setValue("leadId", project?._id ?? "");
                }}
              /> */}

              <ClientSelector
                placeholder="Select Project"
                // minLifecycleStatus="proposal_sent"
                maxLifecycleStatus="sent_to_admin"
                value={leadId}
                onValueChange={(lead) => {
                  setValue("leadId", lead?.id ?? "");
                  if (lead) {
                    setValue(
                      "lineItems.0.quantity",
                      getValues("lineItems.0.quantity") || 1,
                    );
                    if (!getValues("lineItems.0.description")) {
                      setValue("lineItems.0.description", "Project Quote");
                    }
                    if (lead.customer && lead.customer !== "N/A") {
                      setValue("clientName", lead.customer);
                    }
                    if (lead.customerId) {
                      setValue("clientId", lead.customerId);
                    }

                    // Populate recipient address default values on lead selection
                    const customerName =
                      lead.customer && lead.customer !== "N/A"
                        ? lead.customer
                        : lead.name;
                    setValue("recipientAddress.companyName", customerName);

                    if (lead.installAddress) {
                      if (lead.installAddress.line1) {
                        setValue(
                          "recipientAddress.line1",
                          lead.installAddress.line1,
                        );
                      }
                      if (lead.installAddress.city) {
                        setValue(
                          "recipientAddress.city",
                          lead.installAddress.city,
                        );
                      }
                      if (lead.installAddress.state) {
                        setValue(
                          "recipientAddress.state",
                          lead.installAddress.state,
                        );
                      }
                      if (lead.installAddress.postalCode) {
                        setValue(
                          "recipientAddress.postalCode",
                          lead.installAddress.postalCode,
                        );
                      }
                    } else if (lead.location) {
                      const parsed = parseLocationToAddress(lead.location);
                      if (parsed.line1) {
                        setValue("recipientAddress.line1", parsed.line1);
                      }
                      if (parsed.city) {
                        setValue("recipientAddress.city", parsed.city);
                      }
                      if (parsed.state) {
                        setValue("recipientAddress.state", parsed.state);
                      }
                      if (parsed.postalCode) {
                        setValue(
                          "recipientAddress.postalCode",
                          parsed.postalCode,
                        );
                      }
                    }
                    if (!getValues("recipientAddress.country")) {
                      setValue("recipientAddress.country", "United States");
                    }
                  }
                }}
              />

              {/* Recipient Address Preview */}
              {Boolean(
                recipientAddress.companyName ||
                recipientAddress.line1 ||
                recipientAddress.city,
              ) && (
                <div className="w-full max-w-xs space-y-1 text-left self-end pt-1">
                  <div className="text-base font-bold text-gray-900 tracking-tight">
                    {recipientAddress.companyName}
                  </div>

                  <div className="text-sm text-gray-600 leading-relaxed space-y-0.5">
                    {recipientAddress.line1 && (
                      <div>{recipientAddress.line1}</div>
                    )}
                    {recipientAddress.line2 && (
                      <div>{recipientAddress.line2}</div>
                    )}
                    {(recipientAddress.city ||
                      recipientAddress.state ||
                      recipientAddress.postalCode) && (
                      <div>
                        {[
                          recipientAddress.city,
                          [recipientAddress.state, recipientAddress.postalCode]
                            .filter(Boolean)
                            .join(" "),
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </div>
                    )}
                    {recipientAddress.country && (
                      <div>{recipientAddress.country}</div>
                    )}
                  </div>

                  {!isSummaryReadOnly && (
                    <EditAddressDialog
                      initialValues={recipientAddress}
                      title="Edit Recipient Address"
                      description="Update the bill-to / customer address details for this invoice."
                      onDone={(newAddr) => {
                        setValue("recipientAddress", newAddr, {
                          shouldDirty: true,
                        });
                      }}
                    >
                      <button
                        type="button"
                        className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer block pt-1 text-left"
                      >
                        Edit address
                      </button>
                    </EditAddressDialog>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Invoice #
                </label>
                <Input
                  id="invoiceNumber"
                  disabled
                  {...register("invoiceNumber")}
                  className="bg-white border-gray-200 h-11"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Date
                </label>
                <div className="relative">
                  <Input
                    id="date"
                    type="date"
                    placeholder="dd/mm/yyyy"
                    {...register("date")}
                    min={new Date().toISOString().split("T")[0]}
                    className="bg-white border-gray-200 h-11"
                  />
                  <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">
                  Days to pay
                </label>
                <Input
                  id="daysToPay"
                  type="number"
                  {...register("daysToPay")}
                  className="bg-white border-gray-200 h-11"
                />
              </div>
              <div className="space-y-2">
                {/* hide in create */}
                <label className="text-sm font-medium text-gray-700">
                  PO number
                </label>
                <Input
                  id="poNumber"
                  placeholder="PO number"
                  disabled
                  {...register("poNumber")}
                  className="bg-white border-gray-200 h-11"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section Headers */}
        <div className="hidden md:grid grid-cols-12 gap-4 bg-gray-50/50 py-3 px-4 rounded-lg mb-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
          <div className="col-span-5">Description</div>
          <div className="col-span-2 text-center">Rate</div>
          {/* <div className="col-span-1 text-center">Markup</div> */}
          <div className="col-span-2 text-center">Quantity</div>
          <div className="col-span-1 text-center">Tax</div>
          <div className="col-span-1 text-right">Total</div>
        </div>

        {/* <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Controller
              control={control}
              name="groupSections"
              render={({ field }) => (
                <div
                  onClick={() => field.onChange(!field.value)}
                  className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${field.value ? "bg-blue-600" : "bg-gray-200"
                    }`}
                >
                  <div
                    className={`w-5 h-5 bg-white rounded-full shadow-sm absolute border border-gray-300 transition-transform ${field.value ? "left-5" : "left-0"
                      }`}
                  ></div>
                </div>
              )}
            />
            <span className="text-sm text-gray-500 font-medium">
              Group items into Sections
            </span>
          </div>
        </div> */}

        {/* Invoice Items List */}
        <div className="space-y-4">
          {fields.map((field, index) => {
            const item = watchLineItems?.[index] || field;
            return (
              <InvoiceLineItem
                key={field.fieldId || field.id}
                field={field}
                index={index}
                item={item}
                control={control}
                register={register}
                getValues={getValues}
                setValue={setValue}
                remove={remove}
                taxes={taxes}
                markupValue={markupValue}
                markupType={markupType}
              />
            );
          })}
        </div>

        {/* Add Line Item Button (commented out for now) */}
        {/* <div className="mt-4">
          <Button
            variant="outline"
            onClick={addLineItem}
            className="w-full border-blue-500 text-blue-600 hover:bg-blue-50 h-12 border-dashed flex items-center justify-center gap-2 font-medium"
          >
            <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center text-white">
              <Plus className="w-3.5 h-3.5" />
            </div>
            ADD LINE ITEM
          </Button>
        </div> */}

        {/* Footer Summary */}
        <div className="mt-12 flex flex-col lg:flex-row justify-between items-start gap-10">
          {/* Left: Banking & Wire Info */}
          <div className="w-full max-w-md bg-white">
            <div className="flex justify-between items-center pb-2 border-b border-gray-200">
              <h3 className="text-base font-bold text-gray-900">
                Banking & Wire Info
              </h3>
              {!isSummaryReadOnly && (
                <EditBankInfoDialog
                  initialValues={bankDetails}
                  onDone={(newBank) => {
                    setValue("bankDetails", newBank, { shouldDirty: true });
                  }}
                >
                  <button
                    type="button"
                    className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                </EditBankInfoDialog>
              )}
            </div>

            <div className="py-2.5 space-y-2 text-sm">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Bank</span>
                <span className="font-semibold text-gray-900">
                  {bankDetails.bankName || "-"}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Account Name</span>
                <span className="font-semibold text-gray-900">
                  {bankDetails.accountName || "-"}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Account #</span>
                <span className="font-semibold text-gray-900">
                  {bankDetails.accountNumber || "-"}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Routing #</span>
                <span className="font-semibold text-gray-900">
                  {bankDetails.routingNumber || "-"}
                </span>
              </div>
              {Boolean(bankDetails.swiftCode) && (
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">SWIFT</span>
                  <span className="font-semibold text-gray-900">
                    {bankDetails.swiftCode}
                  </span>
                </div>
              )}
              {Boolean(bankDetails.iban) && (
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">IBAN</span>
                  <span className="font-semibold text-gray-900">
                    {bankDetails.iban}
                  </span>
                </div>
              )}
            </div>

            {Boolean(bankDetails.paymentInstructions) && (
              <div className="pt-2 border-t border-gray-200">
                <p className="text-sm text-gray-500 italic">
                  Memo: {bankDetails.paymentInstructions}
                </p>
              </div>
            )}
          </div>

          {/* Right: Totals Summary */}
          <div className="w-full max-w-sm space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span className="text-gray-900 font-medium">
                $
                {calculateSubtotal().toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
            <div className="flex justify-between text-sm gap-4">
              <span className="text-gray-500 shrink-0">Markup</span>

              {markupValue.trim() ? (
                <div className="flex items-center gap-3 text-right">
                  <span className="text-gray-900 font-medium">
                    {formatAdjustmentDisplay(
                      markupValue,
                      markupType,
                      calculateSubtotal(),
                    )}
                  </span>
                  {!isSummaryReadOnly && (
                    <>
                      <AddMarkupDialog
                        initialType={markupType}
                        initialValue={markupValue}
                        maxAmount={calculateSubtotal()}
                        onDone={({ type, value }) => {
                          setValue("markupType", type);
                          setValue("markupValue", value);
                        }}
                      >
                        <button
                          type="button"
                          className="text-blue-500 text-xs font-medium hover:underline"
                        >
                          Edit
                        </button>
                      </AddMarkupDialog>
                      <button
                        type="button"
                        onClick={() => setValue("markupValue", "")}
                        className="text-gray-500 hover:text-red-500"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              ) : isSummaryReadOnly ? (
                <span className="text-gray-400">—</span>
              ) : (
                <AddMarkupDialog
                  initialType={markupType}
                  initialValue={markupValue}
                  maxAmount={calculateSubtotal()}
                  onDone={({ type, value }) => {
                    setValue("markupType", type);
                    setValue("markupValue", value);
                  }}
                >
                  <button
                    type="button"
                    className="text-blue-500 text-xs font-medium hover:underline"
                  >
                    Add
                  </button>
                </AddMarkupDialog>
              )}
            </div>
            <div className="flex justify-between text-sm gap-4">
              <span className="text-gray-500 shrink-0">Discount</span>

              {discountValue.trim() ? (
                <div className="flex items-center gap-3 text-right">
                  <span className="text-gray-900 font-medium">
                    {formatAdjustmentDisplay(
                      discountValue,
                      discountType,
                      subtotalWithMarkup,
                    )}
                  </span>
                  {!isSummaryReadOnly && (
                    <>
                      <AddDiscountDialog
                        initialType={discountType}
                        initialValue={discountValue}
                        maxAmount={subtotalWithMarkup}
                        onDone={({ type, value }) => {
                          setValue("discountType", type);
                          setValue("discountValue", value);
                        }}
                      >
                        <button
                          type="button"
                          className="text-blue-500 text-xs font-medium hover:underline"
                        >
                          Edit
                        </button>
                      </AddDiscountDialog>
                      <button
                        type="button"
                        onClick={() => setValue("discountValue", "")}
                        className="text-gray-500 hover:text-red-500"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              ) : isSummaryReadOnly ? (
                <span className="text-gray-400">—</span>
              ) : (
                <AddDiscountDialog
                  initialType={discountType}
                  initialValue={discountValue}
                  maxAmount={subtotalWithMarkup}
                  onDone={({ type, value }) => {
                    setValue("discountType", type);
                    setValue("discountValue", value);
                  }}
                >
                  <button
                    type="button"
                    className="text-blue-500 text-xs font-medium hover:underline"
                  >
                    Add
                  </button>
                </AddDiscountDialog>
              )}
            </div>
            <div className="flex justify-between text-sm gap-4">
              <span className="text-gray-500 shrink-0">Request a deposit</span>

              {depositValue.trim() ? (
                <div className="flex items-center gap-3 text-right">
                  <span className="text-gray-900 font-medium">
                    {formatAdjustmentDisplay(
                      depositValue,
                      depositType,
                      invoiceTotal,
                    )}
                  </span>
                  {!isSummaryReadOnly && (
                    <>
                      <AddDepositDialog
                        initialType={depositType}
                        initialValue={depositValue}
                        maxAmount={invoiceTotal}
                        reservedScheduleValue={
                          scheduleAllocatedTotal > 0
                            ? String(scheduleAllocatedTotal)
                            : ""
                        }
                        reservedScheduleType={paymentScheduleType}
                        onDone={({ type, value }) =>
                          syncDepositToSchedule(type, value)
                        }
                      >
                        <button
                          type="button"
                          className="text-blue-500 text-xs font-medium hover:underline"
                        >
                          Edit
                        </button>
                      </AddDepositDialog>
                      {!hasNonDepositSchedulePayments && (
                        <button
                          type="button"
                          onClick={clearDepositFromSchedule}
                          className="text-gray-500 hover:text-red-500"
                        >
                          Remove
                        </button>
                      )}
                    </>
                  )}
                </div>
              ) : isSummaryReadOnly ? (
                <span className="text-gray-400">—</span>
              ) : (
                <AddDepositDialog
                  initialType={depositType}
                  initialValue={depositValue}
                  maxAmount={invoiceTotal}
                  reservedScheduleValue={
                    scheduleAllocatedTotal > 0
                      ? String(scheduleAllocatedTotal)
                      : ""
                  }
                  reservedScheduleType={paymentScheduleType}
                  onDone={({ type, value }) =>
                    syncDepositToSchedule(type, value)
                  }
                >
                  <button
                    type="button"
                    className="text-blue-500 text-xs font-medium hover:underline"
                  >
                    Add
                  </button>
                </AddDepositDialog>
              )}
            </div>

            <div className="flex justify-between text-sm gap-4">
              <span className="text-gray-500 shrink-0">Payment Schedule</span>

              {hasNonDepositSchedulePayments ? (
                <div className="flex items-center gap-3 text-right">
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    {formatPaymentScheduleDisplay(
                      schedulePaymentsWithDeposit,
                      paymentScheduleType,
                    ).map((label, index) => (
                      <div
                        key={`${label}-${index}`}
                        className="bg-gray-100 px-3 py-1 rounded text-sm text-gray-900"
                      >
                        {label}
                      </div>
                    ))}

                    {!isSummaryReadOnly && (
                      <PaymentScheduleDialog
                        leadId={leadId}
                        maxAmount={invoiceTotal}
                        depositType={depositType}
                        depositValue={depositValue}
                        existingScheduleId={paymentScheduleId}
                        initialType={paymentScheduleType}
                        initialPayments={schedulePaymentsWithDeposit}
                        onDone={handlePaymentScheduleDone}
                      >
                        <button
                          type="button"
                          className="text-blue-500 text-xs font-medium hover:underline"
                        >
                          Edit
                        </button>
                      </PaymentScheduleDialog>
                    )}
                  </div>
                </div>
              ) : depositValue.trim() ? (
                <div className="flex items-center gap-3 text-right">
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    {formatPaymentScheduleDisplay(
                      schedulePaymentsWithDeposit,
                      paymentScheduleType,
                    ).map((label, index) => (
                      <div
                        key={`${label}-${index}`}
                        className="bg-gray-100 px-3 py-1 rounded text-sm text-gray-900"
                      >
                        {label}
                      </div>
                    ))}
                  </div>
                  {!isSummaryReadOnly && (
                    <PaymentScheduleDialog
                      leadId={leadId}
                      maxAmount={invoiceTotal}
                      depositType={depositType}
                      depositValue={depositValue}
                      existingScheduleId={paymentScheduleId}
                      initialType={paymentScheduleType}
                      initialPayments={schedulePaymentsWithDeposit}
                      onDone={handlePaymentScheduleDone}
                    >
                      <button
                        type="button"
                        className="text-blue-500 text-xs font-medium hover:underline"
                      >
                        Add
                      </button>
                    </PaymentScheduleDialog>
                  )}
                </div>
              ) : isSummaryReadOnly ? (
                <span className="text-gray-400">—</span>
              ) : (
                <PaymentScheduleDialog
                  leadId={leadId}
                  maxAmount={invoiceTotal}
                  depositType={depositType}
                  depositValue={depositValue}
                  existingScheduleId={paymentScheduleId}
                  initialType={paymentScheduleType}
                  initialPayments={schedulePaymentsWithDeposit}
                  onDone={handlePaymentScheduleDone}
                >
                  <button
                    type="button"
                    className="text-blue-500 text-xs font-medium hover:underline"
                  >
                    Add
                  </button>
                </PaymentScheduleDialog>
              )}
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-gray-100">
              <span className="text-gray-500">Tax</span>

              <div className="flex items-center gap-3">
                <span className="text-gray-900">
                  $
                  {calculateTax().toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-gray-100">
              <span className="xl:text-lg font-bold text-gray-600">
                Total(USD)
              </span>
              <span className="xl:text-xl font-bold text-gray-800">
                $
                {calculateTotal().toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
