import {
  applicationListSchema,
  companyReviewsSchema,
  createdSchema,
  cvLinkSchema,
  cvListSchema,
  employerSchema,
  jobDetailsSchema,
  jobListSchema,
  jobReviewSchema,
  jobReviewsSchema,
  managedJobSchema,
  type AnswerStatus,
  type ApplyInput,
  type CompanyInput,
  type Decision,
  type JobInput,
} from "@compilex/shared";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { z } from "zod";
import { api } from "./client";

/** Everything here depends on who is signed in. `useIdentityChange` throws it away when that changes. */
const key = "jobs";

const useRead = <T>(path: string, schema: z.ZodType<T>) => useQuery({ queryKey: [key, path], queryFn: () => api.get(path, schema) });

/** Keeps the page before on the screen until the next one is there. */
const useList = <T>(path: string, schema: z.ZodType<T>) =>
  useQuery({ queryKey: [key, path], queryFn: () => api.get(path, schema), placeholderData: keepPreviousData });

/** A job with one page of its applications. The page before stays on the screen meanwhile, but never the one of another job. */
const useJobPage = <T extends { id: string }>(path: string, id: string, page: number, schema: z.ZodType<T>) =>
  useQuery({
    queryKey: [key, path, id, page],
    queryFn: () => api.get(`${path}/${encodeURIComponent(id)}?page=${page}`, schema),
    placeholderData: (before) => (before?.id === id ? before : undefined),
  });

/** One step changes several lists, for example the status of a job and the board. So all of them are read again. */
function useChange<Input, Result>(change: (input: Input) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: change, onSettled: () => queryClient.invalidateQueries({ queryKey: [key] }) });
}

// Everyone

export const useJobs = (query: string) => useList(`/jobs?${query}`, jobListSchema);
export const useJob = (id: string) => useRead(`/jobs/${encodeURIComponent(id)}`, jobDetailsSchema);

// Learners

export const useApplications = () => useRead("/me/applications", applicationListSchema);
export const useCvs = () => useRead("/me/cvs", cvListSchema);
export const useApply = (jobId: string) =>
  useChange((input: ApplyInput) => api.post(`/jobs/${jobId}/applications`, input, createdSchema));
export const useWithdraw = () => useChange((id: string) => api.send("POST", `/applications/${id}/withdraw`));
export const useUploadCv = () => useChange((file: File) => api.upload("/me/cvs", file, createdSchema));
export const useDeleteCv = () => useChange((id: string) => api.send("DELETE", `/me/cvs/${id}`));

/** Asks for a link that works once more for a minute, and lets the browser save the file. */
export const useOpenCv = (path: string) =>
  useMutation({
    mutationFn: () => api.post(path, {}, cvLinkSchema),
    onSuccess: (link) => window.location.assign(`/api${link.path}`),
  });

// Employers

export const useEmployer = () => useRead("/me/jobs", employerSchema);
export const useManagedJob = (id: string, page = 1) => useJobPage("/me/jobs", id, page, managedJobSchema);
export const useSaveCompany = (id: string | null) =>
  useChange((input: CompanyInput) => (id ? api.send("PATCH", `/me/companies/${id}`, input) : api.send("POST", "/me/companies", input)));
export const useAddJob = (companyId: string) =>
  useChange((input: JobInput) => api.post("/me/jobs", { ...input, companyId }, createdSchema));
export const useSaveJob = (id: string) => useChange((input: JobInput) => api.send("PATCH", `/me/jobs/${id}`, input));
export const useCloseJob = (id: string) => useChange(() => api.send("POST", `/me/jobs/${id}/close`));
export const useAnswer = (applicationId: string) =>
  useChange((status: AnswerStatus) => api.send("PATCH", `/applications/${applicationId}/status`, { status }));

// Admins

export const useCompanyReviews = (query: string) => useList(`/admin/companies?${query}`, companyReviewsSchema);
export const useJobReviews = (query: string) => useList(`/admin/jobs?${query}`, jobReviewsSchema);
export const useJobReview = (id: string, page: number) => useJobPage("/admin/jobs", id, page, jobReviewSchema);
export const useDecide = (kind: "companies" | "jobs", id: string) =>
  useChange((decision: Decision) => api.send("POST", `/admin/${kind}/${id}/decision`, decision));
