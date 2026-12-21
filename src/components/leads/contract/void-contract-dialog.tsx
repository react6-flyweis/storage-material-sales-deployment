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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import SuccessDialog from "@/components/success-dialog";
import { getApiErrorMessage } from "@/lib/api-error";
import { useVoidContractMutation } from "@/modules/leads/leads.hooks";

type VoidContractDialogProps = {
  leadId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function VoidContractDialog({
  leadId,
  open,
  onOpenChange,
}: VoidContractDialogProps) {
  const mutation = useVoidContractMutation();
  const [reason, setReason] = React.useState("");
  const [reasonError, setReasonError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setReason("");
    setReasonError(null);
    setFormError(null);
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!reason.trim()) {
      setReasonError("A reason is required");
      return;
    }
    setReasonError(null);
    try {
      await mutation.mutateAsync({ leadId, reason: reason.trim() });
      onOpenChange(false);
      setDone(true);
    } catch (err) {
      setFormError(
        getApiErrorMessage(
          err,
          "Could not void the contract. Please try again.",
        ),
      );
    }
  };

  const isPending = mutation.isPending;

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => !isPending && onOpenChange(v)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Void contract</DialogTitle>
            <DialogDescription>
              The signing link stops working for everyone on this envelope. You
              can send a new contract afterwards.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="void-reason">Reason</Label>
              <Textarea
                id="void-reason"
                rows={3}
                placeholder="e.g. Wrong email address"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                aria-invalid={Boolean(reasonError)}
              />
              {reasonError && (
                <p className="text-xs text-red-600">{reasonError}</p>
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
              <Button
                type="submit"
                variant="destructive"
                disabled={isPending}
                className="gap-2"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Void contract
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <SuccessDialog
        open={done}
        onClose={() => setDone(false)}
        title="Contract voided"
      />
    </>
  );
}
