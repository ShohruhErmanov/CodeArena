import type { PracticeTrack } from "@/features/practice/api";
import { api } from "@/lib/api/client";

/** Admin dashboard API. The server checks the role on every request. */
export interface AdminOverview {
  users: { total: number; admins: number; suspended: number };
  practice: Array<{ track: PracticeTrack; lessons: number; challenges: number; submissions: number; completions: number }>;
}

export interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export const AUDIT_PAGE_SIZE = 10;

export const adminApi = {
  overview: () => api.get<AdminOverview>("/admin/overview"),
  audit: (page: number) => api.page<AuditEntry>(`/admin/audit-logs?page=${page}&pageSize=${AUDIT_PAGE_SIZE}`),
};
