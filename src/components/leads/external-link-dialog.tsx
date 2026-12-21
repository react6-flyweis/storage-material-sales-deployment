import { ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ExternalLinkDialogProps = {
  /** URL to confirm; `null` keeps the dialog closed. */
  url: string | null;
  onClose: () => void;
  /** Wording for what is being opened, e.g. "link" or "file". */
  kind?: "link" | "file";
};

function getHostname(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/**
 * Asks before leaving the panel for a URL that came from a chat message
 * (customer links and Messenger files). Continue opens it in a new tab.
 */
export default function ExternalLinkDialog({ url, onClose, kind = "link" }: ExternalLinkDialogProps) {
  return (
    <Dialog open={url !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{kind === "file" ? "Open file?" : "Open external link?"}</DialogTitle>
          <DialogDescription>
            {kind === "file"
              ? "This file was sent in the chat and will open in a new tab."
              : "This link was sent in the chat and leads outside the panel. Only continue if you trust it."}
          </DialogDescription>
        </DialogHeader>

        {url && (
          <div className="rounded-md border bg-muted/50 p-3">
            <p className="text-sm font-medium">{getHostname(url)}</p>
            <p className="mt-1 break-all text-xs text-muted-foreground">{url}</p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className={cn(buttonVariants(), "gap-1.5")}
            >
              <ExternalLink className="h-4 w-4" />
              {kind === "file" ? "Open file" : "Open link"}
            </a>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
