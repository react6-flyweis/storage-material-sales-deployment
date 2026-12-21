import type { ChatAttachment } from "@/modules/leads/leads.api";

/** Text Messenger stores when the customer sent media and no words. */
export const ATTACHMENT_PLACEHOLDER = "[Sent an attachment]";

/** True for http(s) URLs only — keeps javascript: / data: values out of href and src. */
export function isHttpUrl(value: unknown): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

/** Message text to show: the placeholder is dropped once the real attachment can be shown. */
export function getMessageBodyText(content: string | undefined, attachments: ChatAttachment[]) {
  const text = content ?? "";
  if (attachments.length > 0 && text.trim() === ATTACHMENT_PLACEHOLDER) return "";
  return text;
}
