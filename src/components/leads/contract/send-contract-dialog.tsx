import * as React from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import SuccessDialog from "@/components/success-dialog";
import { getApiErrorMessage } from "@/lib/api-error";
import { useSendContractMutation } from "@/modules/leads/leads.hooks";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SendContractDefaults = {
  signerName?: string;
  signerEmail?: string;
  message?: string;
  cc?: string[];
  companySignerName?: string;
  companySignerEmail?: string;
};

type SendContractDialogProps = {
  leadId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Uses POST /resend instead of /send (fixes signer on an open envelope, or starts a new one). */
  resend?: boolean;
  defaults?: SendContractDefaults;
};

type FieldErrors = Partial<
  Record<
    "signerName" | "signerEmail" | "cc" | "companyName" | "companyEmail",
    string
  >
>;

function parseCc(value: string) {
  return value
    .split(/[,;\s]+/)
    .map((v) => v.trim())
    .filter(Boolean);
}

export default function SendContractDialog({
  leadId,
  open,
  onOpenChange,
  resend = false,
  defaults,
}: SendContractDialogProps) {
  const mutation = useSendContractMutation();
  const [signerName, setSignerName] = React.useState("");
  const [signerEmail, setSignerEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [cc, setCc] = React.useState("");
  const [withCompany, setWithCompany] = React.useState(false);
  const [companyName, setCompanyName] = React.useState("");
  const [companyEmail, setCompanyEmail] = React.useState("");
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  // Reset the form from the defaults only at the moment the dialog opens, so background
  // polling (which hands us a new defaults object) doesn't wipe what the user is typing.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSignerName(defaults?.signerName ?? "");
      setSignerEmail(defaults?.signerEmail ?? "");
      setMessage(
        defaults?.message ||
          "Please review and sign the fabrication agreement.",
      );
      setCc((defaults?.cc ?? []).join(", "));
      const hasCompany = Boolean(defaults?.companySignerEmail);
      setWithCompany(hasCompany);
      setCompanyName(defaults?.companySignerName ?? "");
      setCompanyEmail(defaults?.companySignerEmail ?? "");
      setErrors({});
      setFormError(null);
    }
  }

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!signerName.trim()) next.signerName = "Signer name is required";
    if (!signerEmail.trim()) next.signerEmail = "Signer email is required";
    else if (!EMAIL_RE.test(signerEmail.trim()))
      next.signerEmail = "Enter a valid email";
    const badCc = parseCc(cc).find((e) => !EMAIL_RE.test(e));
    if (badCc) next.cc = `"${badCc}" is not a valid email`;
    if (withCompany) {
      if (!companyName.trim())
        next.companyName = "Company signer name is required";
      if (!companyEmail.trim())
        next.companyEmail = "Company signer email is required";
      else if (!EMAIL_RE.test(companyEmail.trim()))
        next.companyEmail = "Enter a valid email";
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) return;

    const ccList = parseCc(cc);
    try {
      await mutation.mutateAsync({
        leadId,
        resend,
        payload: {
          signerName: signerName.trim(),
          signerEmail: signerEmail.trim(),
          ...(message.trim() ? { message: message.trim() } : {}),
          ...(ccList.length ? { cc: ccList } : {}),
          ...(withCompany
            ? {
                companySigner: {
                  name: companyName.trim(),
                  email: companyEmail.trim(),
                },
              }
            : {}),
        },
      });
      onOpenChange(false);
      setSentTo(signerEmail.trim());
    } catch (err) {
      setFormError(
        getApiErrorMessage(
          err,
          "Could not send the contract. Please try again.",
        ),
      );
    }
  };

  const isPending = mutation.isPending;

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !isPending && onOpenChange(v)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {resend ? "Resend contract" : "Send contract for signature"}
            </DialogTitle>
            <DialogDescription>
              DocuSign emails the signer a link to review and sign the
              agreement. The PDF is built from this lead's quote.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="signer-name">Signer name</Label>
                <Input
                  id="signer-name"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  aria-invalid={Boolean(errors.signerName)}
                />
                {errors.signerName && (
                  <p className="text-xs text-red-600">{errors.signerName}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signer-email">Signer email</Label>
                <Input
                  id="signer-email"
                  type="email"
                  value={signerEmail}
                  onChange={(e) => setSignerEmail(e.target.value)}
                  aria-invalid={Boolean(errors.signerEmail)}
                />
                {errors.signerEmail && (
                  <p className="text-xs text-red-600">{errors.signerEmail}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contract-message">Email message</Label>
              <Textarea
                id="contract-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contract-cc">CC (optional)</Label>
              <Input
                id="contract-cc"
                placeholder="ops@example.com, billing@example.com"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                aria-invalid={Boolean(errors.cc)}
              />
              {errors.cc ? (
                <p className="text-xs text-red-600">{errors.cc}</p>
              ) : (
                <p className="text-xs text-slate-500">
                  CC recipients get a copy but don't sign.
                </p>
              )}
            </div>

            <div className="rounded-lg border p-3 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Company countersigner
                  </p>
                  <p className="text-xs text-slate-500">
                    Signs after the customer.
                  </p>
                </div>
                <Switch
                  checked={withCompany}
                  onCheckedChange={setWithCompany}
                />
              </div>
              {withCompany && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="company-name">Name</Label>
                    <Input
                      id="company-name"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      aria-invalid={Boolean(errors.companyName)}
                    />
                    {errors.companyName && (
                      <p className="text-xs text-red-600">
                        {errors.companyName}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="company-email">Email</Label>
                    <Input
                      id="company-email"
                      type="email"
                      value={companyEmail}
                      onChange={(e) => setCompanyEmail(e.target.value)}
                      aria-invalid={Boolean(errors.companyEmail)}
                    />
                    {errors.companyEmail && (
                      <p className="text-xs text-red-600">
                        {errors.companyEmail}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending} className="gap-2">
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {resend ? "Resend" : "Send via DocuSign"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <SuccessDialog
        open={Boolean(sentTo)}
        onClose={() => setSentTo(null)}
        title={resend ? "Contract resent" : "Contract sent"}
        description={
          sentTo ? `DocuSign has emailed ${sentTo} a link to sign.` : undefined
        }
      />
    </>
  );
}
