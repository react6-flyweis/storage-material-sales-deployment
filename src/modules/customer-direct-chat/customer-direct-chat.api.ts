import { apiClient } from "@/modules/auth/auth.api";
import type {
  CustomerDirectConversation,
  CustomerDirectMessage,
  CustomerDirectConversationsResponse,
  CustomerDirectMessagesResponse,
} from "./customer-direct-chat.types";

export interface GetCustomerConversationsParams {
  search?: string;
  page?: number;
  limit?: number;
}

export interface GetCustomerMessagesParams {
  page?: number;
  limit?: number;
}

export interface CustomerDirectMessagesPage {
  messages: CustomerDirectMessage[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export async function getCustomerDirectConversations(
  params?: GetCustomerConversationsParams
): Promise<CustomerDirectConversation[]> {
  const query = new URLSearchParams();
  if (params?.search) query.append("search", params.search);
  if (params?.page) query.append("page", String(params.page));
  if (params?.limit) query.append("limit", String(params.limit));

  const qs = query.toString();
  const url = `/api/sales/customer-direct-chat/conversations${qs ? `?${qs}` : ""}`;

  const response = await apiClient.get<CustomerDirectConversationsResponse>(url);
  const data = response.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.conversations)) return data.conversations;
  if (data?.data && "conversations" in data.data && Array.isArray(data.data.conversations)) {
    return data.data.conversations;
  }
  if (data?.data && Array.isArray(data.data)) {
    return data.data;
  }
  return [];
}

export async function getCustomerDirectMessagesPage(
  customerId: string,
  params?: GetCustomerMessagesParams
): Promise<CustomerDirectMessagesPage> {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 50;

  if (!customerId) {
    return { messages: [], total: 0, page, limit, hasMore: false };
  }

  const query = new URLSearchParams();
  query.append("page", String(page));
  query.append("limit", String(limit));

  const url = `/api/sales/customer-direct-chat/${encodeURIComponent(customerId)}/messages?${query.toString()}`;
  const response = await apiClient.get<CustomerDirectMessagesResponse>(url);
  const data = response.data;

  let messages: CustomerDirectMessage[] = [];
  let total: number | undefined;
  let respPage = page;
  let respLimit = limit;

  if (Array.isArray(data)) {
    messages = data;
  } else if (Array.isArray(data?.messages)) {
    messages = data.messages;
  } else if (data?.data && !Array.isArray(data.data) && "messages" in data.data) {
    messages = Array.isArray(data.data.messages) ? data.data.messages : [];
    total = data.data.total;
    respPage = data.data.page ?? page;
    respLimit = data.data.limit ?? limit;
  } else if (data?.data && Array.isArray(data.data)) {
    messages = data.data;
  }

  const resolvedTotal = total ?? messages.length;
  const hasMore =
    total !== undefined
      ? respPage * respLimit < total
      : messages.length >= respLimit;

  return {
    messages,
    total: resolvedTotal,
    page: respPage,
    limit: respLimit,
    hasMore,
  };
}

export async function getCustomerDirectMessages(
  customerId: string,
  params?: GetCustomerMessagesParams
): Promise<CustomerDirectMessage[]> {
  const result = await getCustomerDirectMessagesPage(customerId, params);
  return result.messages;
}

export async function sendCustomerDirectMessage(
  customerId: string,
  content: string
): Promise<CustomerDirectMessage> {
  const url = `/api/sales/customer-direct-chat/${encodeURIComponent(customerId)}/messages`;
  const response = await apiClient.post(url, { content });
  const raw = response.data?.data ?? response.data;
  return raw;
}
