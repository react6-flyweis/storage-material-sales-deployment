import { useState } from "react";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { isHttpUrl } from "@/lib/chat-message-body";
import type { ChatAttachment } from "@/modules/leads/leads.api";
import ExternalLinkDialog from "@/components/leads/external-link-dialog";
import ImageLightboxDialog from "@/components/leads/image-lightbox-dialog";

type ChatAttachmentsProps = {
  attachments: ChatAttachment[];
  /** `onDark` for the blue staff bubble, `onLight` for grey / tinted bubbles. */
  tone?: "onDark" | "onLight";
};

/**
 * Media a customer sent (Messenger): images, video, audio and files, shown inside the bubble.
 * Images open in a lightbox; files ask for confirmation before opening in a new tab.
 */
export default function ChatAttachments({ attachments, tone = "onLight" }: ChatAttachmentsProps) {
  const [lightboxImage, setLightboxImage] = useState<ChatAttachment | null>(null);
  const [pendingFileUrl, setPendingFileUrl] = useState<string | null>(null);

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
          onOpenImage={() => setLightboxImage(attachment)}
          onOpenFile={() => setPendingFileUrl(attachment.url)}
        />
      ))}
      <ImageLightboxDialog image={lightboxImage} onClose={() => setLightboxImage(null)} />
      <ExternalLinkDialog
        kind="file"
        url={pendingFileUrl}
        onClose={() => setPendingFileUrl(null)}
      />
    </div>
  );
}

function AttachmentItem({
  attachment,
  linkClass,
  onOpenImage,
  onOpenFile,
}: {
  attachment: ChatAttachment;
  linkClass: string;
  onOpenImage: () => void;
  onOpenFile: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const { url, title } = attachment;
  const type = attachment.type ?? "file";

  const fileLink = (label: string) => (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
      onClick={(event) => {
        event.preventDefault();
        onOpenFile();
      }}
    >
      {label}
    </a>
  );

  if (failed && (type === "image" || type === "video" || type === "audio")) {
    return <span className="text-xs">Could not load preview — {fileLink("Open attachment")}</span>;
  }

  if (type === "image") {
    return (
      <button
        type="button"
        onClick={onOpenImage}
        className="block cursor-zoom-in rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        aria-label={`View ${title || "image"} full size`}
      >
        <img
          src={url}
          alt={title || "Attachment"}
          loading="lazy"
          onError={() => setFailed(true)}
          className="max-h-72 max-w-[280px] rounded-md bg-white/40 object-contain"
        />
      </button>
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
      {fileLink(title || "Open file")}
    </span>
  );
}
