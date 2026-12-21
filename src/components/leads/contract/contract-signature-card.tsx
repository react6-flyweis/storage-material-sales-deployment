import * as React from "react";
import {
  BellRing,
  Download,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import SuccessDialog from "@/components/success-dialog";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api-error";
import type {
  ContractSignature,
  ContractSignatureStatus,
} from "@/modules/leads/leads.api";
import {
  isContractOpen,
  useRemindContractMutation,
} from "@/modules/leads/leads.hooks";
import SendContractDialog, {
  type SendContractDefaults,
} from "./send-contract-dialog";
import VoidContractDialog from "./void-contract-dialog";

const STATUS_STYLES: Record<ContractSignatureStatus, string> = {
  not_sent: "bg-slate-100 text-slate-700 border-slate-200",
  sent: "bg-blue-50 text-blue-700 border-blue-200",
  delivered: "bg-blue-50 text-blue-700 border-blue-200",
  viewed: "bg-indigo-50 text-indigo-700 border-indigo-200",
  completed: "bg-green-50 text-green-700 border-green-200",
  declined: "bg-red-50 text-red-700 border-red-200",
  voided: "bg-amber-50 text-amber-800 border-amber-200",
  expired: "bg-amber-50 text-amber-800 border-amber-200",
};

export function ContractStatusBadge({
  signature,
}: {
  signature: ContractSignature;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        STATUS_STYLES[signature.status] ?? STATUS_STYLES.not_sent,
      )}
    >
      {isContractOpen(signature.status) && (
        <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
      )}
      {signature.statusLabel}
    </span>
  );
}

function formatDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

type ContractSignatureCardProps = {
  leadId: string;
  signature: ContractSignature;
  /** Prefill for the send form when nothing has been sent yet. */
  customerDefaults: SendContractDefaults;
  isRefreshing?: boolean;
  onRefresh?: () => void;
};

export default function ContractSignatureCard({
  leadId,
  signature,
  customerDefaults,
  isRefreshing = false,
  onRefresh,
}: ContractSignatureCardProps) {
  const remind = useRemindContractMutation();
  const [sendOpen, setSendOpen] = React.useState(false);
  const [resendMode, setResendMode] = React.useState(false);
  const [voidOpen, setVoidOpen] = React.useState(false);
  const [reminded, setReminded] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const open = isContractOpen(signature.status);
  const hasEnvelope = signature.status !== "not_sent";
  const isRetryState = ["declined", "voided", "expired"].includes(
    signature.status,
  );

  // Once an envelope exists, reuse what was sent last time.
  const sendDefaults: SendContractDefaults = hasEnvelope
    ? {
        signerName: signature.signerName || customerDefaults.signerName,
        signerEmail: signature.signerEmail || customerDefaults.signerEmail,
        message: signature.message,
        cc: signature.ccEmails,
        companySignerName: signature.companySignerName,
        companySignerEmail: signature.companySignerEmail,
      }
    : customerDefaults;

  const openSend = (resend: boolean) => {
    setActionError(null);
    setResendMode(resend);
    setSendOpen(true);
  };

  const handleRemind = async () => {
    setActionError(null);
    try {
      await remind.mutateAsync({ leadId });
      setReminded(true);
    } catch (err) {
      setActionError(
        getApiErrorMessage(err, "Could not send a reminder. Please try again."),
      );
    }
  };

  const timeline = [
    { label: "Sent", at: signature.sentAt },
    { label: "Delivered", at: signature.deliveredAt },
    { label: "Opened", at: signature.viewedAt },
    { label: "Signed", at: signature.completedAt },
    { label: "Declined", at: signature.declinedAt },
    { label: "Voided", at: signature.voidedAt },
  ].filter((t) => formatDate(t.at));

  const signers =
    signature.signers && signature.signers.length > 0
      ? signature.signers
      : signature.signerEmail
        ? [
            {
              role: "customer" as const,
              name: signature.signerName,
              email: signature.signerEmail,
            },
          ]
        : [];

  return (
    <Card className="shadow-sm">
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                DocuSign signature
              </h2>
              <ContractStatusBadge signature={signature} />
            </div>
            <p className="text-sm text-slate-500">{signature.documentName}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && hasEnvelope && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="gap-1.5"
                title="Check DocuSign for the latest status"
              >
                <RefreshCw
                  className={cn("h-4 w-4", isRefreshing && "animate-spin")}
                />
                Refresh
              </Button>
            )}
            {signature.canSend && (
              <Button
                size="sm"
                className="gap-1.5"
                onClick={() => openSend(isRetryState)}
              >
                <Send className="h-4 w-4" />
                {isRetryState ? "Send again" : "Send via DocuSign"}
              </Button>
            )}
            {signature.canRemind && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={handleRemind}
                disabled={remind.isPending}
              >
                {remind.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BellRing className="h-4 w-4" />
                )}
                Remind
              </Button>
            )}
            {open && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => openSend(true)}
              >
                <Mail className="h-4 w-4" />
                Change signer
              </Button>
            )}
            {signature.canVoid && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-red-600 hover:text-red-700"
                onClick={() => {
                  setActionError(null);
                  setVoidOpen(true);
                }}
              >
                <XCircle className="h-4 w-4" />
                Void
              </Button>
            )}
            {signature.canDownload && signature.signedPdfUrl && (
              <Button size="sm" variant="secondary" className="gap-1.5" asChild>
                <a
                  href={signature.signedPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Download className="h-4 w-4" />
                  Signed PDF
                </a>
              </Button>
            )}
          </div>
        </div>

        {open && (
          <p className="rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-800">
            Waiting for the customer to sign. They need to use the link in the
            email from DocuSign.
          </p>
        )}
        {signature.status === "declined" && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            Customer declined
            {signature.declineReason ? `: “${signature.declineReason}”` : "."}
          </p>
        )}
        {signature.status === "voided" && signature.voidReason && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Voided: “{signature.voidReason}”
          </p>
        )}
        {signature.status === "expired" && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            The signing link expired before the customer signed.
          </p>
        )}
        {actionError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {actionError}
          </p>
        )}

        {(signers.length > 0 || timeline.length > 0) && (
          <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
            {signers.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Signers
                </p>
                <ul className="space-y-1.5">
                  {signers.map((s, i) => (
                    <li key={`${s.email}-${i}`} className="text-sm">
                      <span className="font-medium text-slate-800">
                        {s.name || s.email}
                      </span>{" "}
                      <span className="text-slate-500">
                        · {s.role === "company" ? "Company" : "Customer"} ·{" "}
                        {s.email}
                      </span>
                    </li>
                  ))}
                </ul>
                {signature.ccEmails && signature.ccEmails.length > 0 && (
                  <p className="text-xs text-slate-500">
                    CC: {signature.ccEmails.join(", ")}
                  </p>
                )}
              </div>
            )}
            {timeline.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  History
                </p>
                <ul className="space-y-1.5">
                  {timeline.map((t) => (
                    <li
                      key={t.label}
                      className="flex justify-between gap-4 text-sm"
                    >
                      <span className="text-slate-700">{t.label}</span>
                      <span className="text-slate-500">{formatDate(t.at)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>

      <SendContractDialog
        leadId={leadId}
        open={sendOpen}
        onOpenChange={setSendOpen}
        resend={resendMode}
        defaults={sendDefaults}
      />
      <VoidContractDialog
        leadId={leadId}
        open={voidOpen}
        onOpenChange={setVoidOpen}
      />
      <SuccessDialog
        open={reminded}
        onClose={() => setReminded(false)}
        title="Reminder sent"
        description="DocuSign has emailed the signer again."
      />
    </Card>
  );
}
