import { auditLogSchema } from "@compilex/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "./client";

export const useAuditLog = (query: string) =>
  useQuery({ queryKey: ["audit", query], queryFn: () => api.get(`/admin/audit?${query}`, auditLogSchema), placeholderData: keepPreviousData });
