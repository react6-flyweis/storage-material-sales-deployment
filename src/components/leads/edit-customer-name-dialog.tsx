import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import SuccessDialog from "@/components/success-dialog";
import { useUpdateLeadCustomerNameMutation } from "@/modules/leads/leads.hooks";
import { getApiErrorMessage } from "@/lib/api-error";
import { isPlaceholderName } from "@/lib/chat-source";

const schema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "First name is required")
    .max(60, "Too long"),
  lastName: z.string().trim().max(60, "Too long"),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Mongo _id of the lead (not the customer). */
  leadId: string;
  firstName?: string | null;
  lastName?: string | null;
  onSaved?: (customer: { firstName?: string; lastName?: string }) => void;
};

/**
 * Edit the customer's name from a lead. Messenger leads often arrive with no name
 * until Meta approves profile access, so staff fill it in here.
 */
export default function EditCustomerNameDialog({
  open,
  onOpenChange,
  leadId,
  firstName,
  lastName,
  onSaved,
}: Props) {
  const mutation = useUpdateLeadCustomerNameMutation();
  const [showSuccess, setShowSuccess] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: "", lastName: "" },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      // Never pre-fill a placeholder such as "Facebook" as if it were a real name.
      firstName: isPlaceholderName(firstName) ? "" : (firstName ?? "").trim(),
      lastName: (lastName ?? "").trim(),
    });
  }, [open, firstName, lastName, reset]);

  const onSubmit = (values: FormValues) => {
    mutation.mutate(
      // lastName "" clears the saved last name.
      { leadId, firstName: values.firstName, lastName: values.lastName },
      {
        onSuccess: (res) => {
          onSaved?.(res.data?.customer ?? values);
          onOpenChange(false);
          setShowSuccess(true);
        },
        onError: (error) => {
          const message = getApiErrorMessage(
            error,
            "Could not update the customer name.",
          );
          // Field-level messages from the API go under the field; the rest above the buttons.
          if (/access denied/i.test(message)) {
            setError("root", {
              message: "This lead isn't assigned to you, so you can't edit the customer's name.",
            });
          } else if (/firstName/i.test(message)) {
            setError("firstName", { message: "First name is required" });
          } else {
            setError("root", { message });
          }
        },
      },
    );
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => !mutation.isPending && onOpenChange(next)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit customer name</DialogTitle>
            <DialogDescription>
              Shown in the chat header, lead list and lead details.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="customer-first-name">First name</Label>
                <Input
                  id="customer-first-name"
                  autoFocus
                  autoComplete="off"
                  aria-invalid={Boolean(errors.firstName)}
                  {...register("firstName")}
                />
                {errors.firstName ? (
                  <p className="text-xs text-red-600">
                    {errors.firstName.message}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="customer-last-name">Last name</Label>
                <Input
                  id="customer-last-name"
                  autoComplete="off"
                  placeholder="Optional"
                  aria-invalid={Boolean(errors.lastName)}
                  {...register("lastName")}
                />
                {errors.lastName ? (
                  <p className="text-xs text-red-600">
                    {errors.lastName.message}
                  </p>
                ) : null}
              </div>
            </div>

            {errors.root ? (
              <p
                role="alert"
                className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {errors.root.message}
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? "Saving..." : "Save name"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <SuccessDialog
        open={showSuccess}
        onClose={() => setShowSuccess(false)}
        title="Customer Name Updated!"
        description="The new name now shows in the chat, lead list and lead details."
      />
    </>
  );
}
