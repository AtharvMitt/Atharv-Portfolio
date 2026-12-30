import type { Portfolio } from "./portfolio.ts";

export type InboxMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
  notification: "queued" | "retrying" | "sent" | null;
};

export type InboxPage = {
  messages: InboxMessage[];
  total: number;
  unread: number;
  hasMore: boolean;
  mailEnabled: boolean;
};

export type PortfolioDraft = { revision: number; content: Portfolio };
