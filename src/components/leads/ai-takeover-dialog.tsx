import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Props = {
  open: boolean;
  customerName?: string;
  isPending?: boolean;
  /** Shown inside the dialog when the takeover request fails. */
  error?: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

/** Confirms "Take over from Sam" — there is no way to hand the thread back to the AI. */
export default function AiTakeoverDialog({
  open,
  customerName,
  isPending,
  error,
  onOpenChange,
  onConfirm,
}: Props) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Take over from Sam?</AlertDialogTitle>
          <AlertDialogDescription>
            Sam will stop replying to {customerName || "this customer"}, and the lead
            will be marked <strong>Hot</strong>. New customer messages will wait for a
            reply from your team. You can&apos;t hand the chat back to Sam later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Not now</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {isPending ? "Taking over..." : "Take over"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
