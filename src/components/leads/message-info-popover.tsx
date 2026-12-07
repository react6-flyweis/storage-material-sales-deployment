import { Check, CheckCheck, Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/**
 * WhatsApp-style "Message info" for one lead chat bubble.
 *
 * The API sends no delivered flag and no read/delivered times — only `isRead`.
 * Staff messages show it as "Read by customer"; today the backend always sends `false`
 * for them, so they read "No". Customer and Sam (AI) messages show no read status.
 */

export type MessageInfo = {
  senderType: "customer" | "ai" | "sales" | "admin";
  senderName?: string | null;
  createdAt: string;
  sourceLabel: string;
  isRead?: boolean;
  attachments?: unknown[];
  links?: string[];
};

const SENDER_ROLE: Record<MessageInfo["senderType"], string> = {
  customer: "Customer",
  ai: "AI",
  sales: "Staff",
  admin: "Staff",
};

/** "Sam (AI)", "Admin · Staff", "Jane Doe · Customer". */
function formatSender(message: MessageInfo, fallbackSenderName?: string) {
  const role = SENDER_ROLE[message.senderType] ?? message.senderType;
  if (message.senderType === "ai") return `${message.senderName || "Sam"} (AI)`;
  const name = message.senderName || fallbackSenderName;
  return name ? `${name} · ${role}` : role;
}

function formatFullDateTime(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <dt className="text-gray-500 shrink-0">{label}</dt>
      <dd className="text-right text-gray-900 break-all">{children}</dd>
    </div>
  );
}

type MessageInfoPopoverProps = {
  message: MessageInfo;
  /** Shown when the message has no senderName (e.g. the customer's name, or "You"). */
  fallbackSenderName?: string;
  className?: string;
};

export default function MessageInfoPopover({
  message,
  fallbackSenderName,
  className,
}: MessageInfoPopoverProps) {
  const isOutgoing = message.senderType !== "customer";
  const isStaffMessage = message.senderType === "admin" || message.senderType === "sales";
  const attachmentCount = message.attachments?.length ?? 0;
  const linkCount = message.links?.length ?? 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Message info"
          title="Message info"
          className={cn(
            "inline-flex h-4 w-4 items-center justify-center rounded text-gray-400 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-gray-400",
            className,
          )}
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent align={isOutgoing ? "end" : "start"} className="w-72 p-3 text-xs">
        <p className="mb-1 text-sm font-semibold text-gray-900">Message info</p>
        <dl className="divide-y divide-gray-100">
          <Row label="Sent">{formatFullDateTime(message.createdAt)}</Row>
          <Row label="From">{formatSender(message, fallbackSenderName)}</Row>
          <Row label="Channel">{message.sourceLabel}</Row>
          {isStaffMessage && (
            <Row label="Read by customer">
              {message.isRead ? (
                <span className="inline-flex items-center gap-1 text-blue-600">
                  <CheckCheck className="h-3.5 w-3.5" /> Yes
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-gray-600">
                  <Check className="h-3.5 w-3.5" /> No
                </span>
              )}
            </Row>
          )}
          {attachmentCount > 0 && <Row label="Attachments">{attachmentCount}</Row>}
          {linkCount > 0 && <Row label="Links">{linkCount}</Row>}
        </dl>
      </PopoverContent>
    </Popover>
  );
}
