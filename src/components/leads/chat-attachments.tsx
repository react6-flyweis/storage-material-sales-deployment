import { useState } from "react";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { isHttpUrl } from "@/lib/chat-message-body";
import type { ChatAttachment } from "@/modules/leads/leads.api";

type ChatAttachmentsProps = {
  attachments: ChatAttachment[];
  /** `onDark` for the blue staff bubble, `onLight` for grey / tinted bubbles. */
  tone?: "onDark" | "onLight";
};

/** Media a customer sent (Messenger): images, video, audio and files, shown inside the bubble. */
export default function ChatAttachments({ attachments, tone = "onLight" }: ChatAttachmentsProps) {
  const safe = attachments.filter((a) => isHttpUrl(a?.url));
  if (safe.length === 0) return null;

  const linkClass = cn(
    "underline underline-offset-2",
    tone === "onDark" ? "text-white hover:text-blue-100" : "text-blue-600 hover:text-blue-800",
  );

  return (
    <div className="flex flex-col gap-2">
      {safe.map((attachment, index) => (
        <AttachmentItem
          key={`${attachment.url}-${index}`}
          attachment={attachment}
          linkClass={linkClass}
        />
      ))}
    </div>
  );
}

function AttachmentItem({
  attachment,
  linkClass,
}: {
  attachment: ChatAttachment;
  linkClass: string;
}) {
  const [failed, setFailed] = useState(false);
  const { url, title } = attachment;
  const type = attachment.type ?? "file";

  const openLink = (label: string) => (
    <a href={url} target="_blank" rel="noopener noreferrer" className={linkClass}>
      {label}
    </a>
  );

  if (failed && (type === "image" || type === "video" || type === "audio")) {
    return <span className="text-xs">Could not load preview — {openLink("Open attachment")}</span>;
  }

  if (type === "image") {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="block">
        <img
          src={url}
          alt={title || "Attachment"}
          loading="lazy"
          onError={() => setFailed(true)}
          className="max-h-72 max-w-[280px] rounded-md bg-white/40 object-contain"
        />
      </a>
    );
  }

  if (type === "video") {
    return (
      <video
        controls
        preload="metadata"
        src={url}
        onError={() => setFailed(true)}
        className="max-w-[280px] rounded-md"
      />
    );
  }

  if (type === "audio") {
    return <audio controls preload="metadata" src={url} onError={() => setFailed(true)} />;
  }

  return (
    <span className="flex items-center gap-1.5">
      <FileText className="h-4 w-4 flex-shrink-0" />
      {openLink(title || "Open file")}
    </span>
  );
}
