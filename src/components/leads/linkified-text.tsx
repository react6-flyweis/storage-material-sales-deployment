import { Fragment, useState } from "react";
import { cn } from "@/lib/utils";
import { isHttpUrl } from "@/lib/chat-message-body";
import ExternalLinkDialog from "@/components/leads/external-link-dialog";

/** Matches http(s) URLs inside plain chat text. */
const URL_PATTERN = /(https?:\/\/[^\s<>"']+)/gi;
/** Punctuation that usually ends a sentence rather than the URL ("see https://x.com."). */
const TRAILING_PUNCTUATION = /[.,!?;:)\]]+$/;

type LinkifiedTextProps = {
  text: string;
  /** Server-parsed URLs (`message.links`). Any not found in `text` are listed after it. */
  links?: string[];
  /** `onDark` for the blue staff bubble, `onLight` for grey / tinted bubbles. */
  tone?: "onDark" | "onLight";
};

/**
 * Chat text with clickable URLs. Builds React nodes (never HTML strings), so message
 * content cannot inject markup. Clicking a link asks for confirmation before it opens
 * in a new tab.
 */
export default function LinkifiedText({ text, links, tone = "onLight" }: LinkifiedTextProps) {
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);
  const linkClass = cn(
    "underline underline-offset-2 break-all",
    tone === "onDark" ? "text-white hover:text-blue-100" : "text-blue-600 hover:text-blue-800",
  );

  const renderLink = (url: string, key: string) => (
    <a
      key={key}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={linkClass}
      onClick={(event) => {
        event.preventDefault();
        setPendingUrl(url);
      }}
    >
      {url}
    </a>
  );

  const found = new Set<string>();
  const parts = text.split(URL_PATTERN);
  const nodes = parts.map((part, index) => {
    // split() with a capture group puts the matched URLs at odd indexes.
    if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
    const trailing = part.match(TRAILING_PUNCTUATION)?.[0] ?? "";
    const url = trailing ? part.slice(0, -trailing.length) : part;
    found.add(url);
    return (
      <Fragment key={index}>
        {renderLink(url, `link-${index}`)}
        {trailing}
      </Fragment>
    );
  });

  const extraLinks = Array.from(new Set(links ?? [])).filter(
    (url) => isHttpUrl(url) && !found.has(url) && !text.includes(url),
  );

  return (
    <>
      {nodes}
      {extraLinks.length > 0 && (
        <span className="mt-1 flex flex-col">
          {extraLinks.map((url) => renderLink(url, `extra-${url}`))}
        </span>
      )}
      <ExternalLinkDialog url={pendingUrl} onClose={() => setPendingUrl(null)} />
    </>
  );
}
