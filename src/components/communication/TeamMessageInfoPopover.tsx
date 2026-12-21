import { Check, CheckCheck, Info, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { TeamMessage } from "@/types/communication";
import type { ChatGroupMember } from "@/modules/team-chat/team-chat.api";

/**
 * WhatsApp-style "Message info" for one Communication (team / customer) chat bubble.
 *
 * Read data the API gives us (no read or delivered times anywhere):
 * - customer chat: `isReadByCustomer` on staff messages
 * - direct / group: `readBy` user ids
 * Read status is only shown on your own messages.
 */

export type TeamChatType = "direct" | "group" | "customer";

const STAFF_ROLE: Record<string, string> = { admin: "Admin", sales: "Sales" };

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

function formatRole(message: TeamMessage, chatType?: TeamChatType) {
  if (chatType === "customer") {
    if (message.senderType === "customer") return "Customer";
    return STAFF_ROLE[message.senderType ?? ""] ?? "Staff";
  }
  return message.senderRole;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <dt className="text-gray-500 shrink-0">{label}</dt>
      <dd className="text-right text-gray-900 break-words">{children}</dd>
    </div>
  );
}

function ReadFlag({ read, yes = "Yes", no = "No" }: { read: boolean; yes?: string; no?: string }) {
  return read ? (
    <span className="inline-flex items-center gap-1 text-blue-600">
      <CheckCheck className="h-3.5 w-3.5" /> {yes}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-gray-600">
      <Check className="h-3.5 w-3.5" /> {no}
    </span>
  );
}

type TeamMessageInfoPopoverProps = {
  message: TeamMessage;
  chatType?: TeamChatType;
  /** The message was sent by the signed-in user. */
  isMe: boolean;
  /** Display name for the sender ("You" for your own messages). */
  senderLabel: string;
  /** Group members, to turn `readBy` ids into names. */
  groupMembers?: ChatGroupMember[];
  /** Footer colour on blue (own) bubbles. */
  onDark?: boolean;
};

export default function TeamMessageInfoPopover({
  message,
  chatType,
  isMe,
  senderLabel,
  groupMembers,
  onDark,
}: TeamMessageInfoPopoverProps) {
  const role = formatRole(message, chatType);
  const attachmentCount = message.attachments?.length ?? 0;
  const readers = (message.readBy ?? []).filter((id) => id && id !== message.senderId);
  const readerNames = readers.map(
    (id) => groupMembers?.find((member) => member._id === id)?.name ?? "Unknown member",
  );

  let readRow: React.ReactNode = null;
  if (isMe && message.status === "pending") {
    readRow = (
      <Row label="Status">
        <span className="inline-flex items-center gap-1 text-gray-600">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending
        </span>
      </Row>
    );
  } else if (isMe && chatType === "customer") {
    readRow = (
      <Row label="Read by customer">
        <ReadFlag read={Boolean(message.isReadByCustomer)} />
      </Row>
    );
  } else if (isMe && chatType === "direct") {
    readRow = (
      <Row label="Read">
        <ReadFlag read={readers.length > 0} />
      </Row>
    );
  } else if (isMe && chatType === "group") {
    readRow = (
      <Row label="Read by">
        {readerNames.length > 0 ? (
          <span className="text-blue-600">{readerNames.join(", ")}</span>
        ) : (
          <span className="text-gray-600">No one yet</span>
        )}
      </Row>
    );
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Message info"
          title="Message info"
          className={cn(
            "inline-flex h-4 w-4 items-center justify-center rounded focus-visible:outline-none focus-visible:ring-1",
            onDark
              ? "text-blue-100 hover:text-white focus-visible:ring-white"
              : "text-slate-400 hover:text-slate-700 focus-visible:ring-slate-400",
          )}
        >
          <Info className="h-3 w-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent align={isMe ? "end" : "start"} className="w-72 p-3 text-xs">
        <p className="mb-1 text-sm font-semibold text-gray-900">Message info</p>
        <dl className="divide-y divide-gray-100">
          <Row label="Sent">{formatFullDateTime(message.createdAt)}</Row>
          <Row label="From">{role ? `${senderLabel} · ${role}` : senderLabel}</Row>
          {readRow}
          {attachmentCount > 0 && <Row label="Attachments">{attachmentCount}</Row>}
        </dl>
      </PopoverContent>
    </Popover>
  );
}
