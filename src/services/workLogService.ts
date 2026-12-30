import api from "@/api/axios";
import { ENDPOINTS } from "@/api/endpoints";
import { getPage } from "@/api/getPage";
import { PageParams } from "@/types/pagination";
import {
  WorkLog,
  WorkLogFilters,
  WorkLogSummary,
  WorkLogWeek,
  PendingWorkLog,
  CreateWorkLogDTO,
  UpdateWorkLogDTO,
} from "@/types/workLog";

// El interceptor de axios ya convierte a/desde camelCase.
export const getMyWorkLogs = (filters: WorkLogFilters) =>
  getPage<WorkLog>(`${ENDPOINTS.WORKLOG}/me`, "worklog", filters);

const getSummary = async (url: string): Promise<WorkLogSummary> => {
  const response = await api.get<{ summary: WorkLogSummary }>(url);
  return response.data.summary;
};

export const getMyWorkLogSummary = () => getSummary(`${ENDPOINTS.WORKLOG}/me/summary`);

export const getMyWeek = async (date: string): Promise<WorkLogWeek> => {
  const response = await api.get<{ week: WorkLogWeek }>(`${ENDPOINTS.WORKLOG}/me/week`, { params: { date } });
  return response.data.week;
};

// * COORDINATOR only: fetch another user's worklog entries
export const getWorkLogsForUser = (userId: string, params: PageParams) =>
  getPage<WorkLog>(`${ENDPOINTS.WORKLOG}/user/${userId}`, "worklog", params);

// * COORDINATOR only
export const getWorkLogSummaryForUser = (userId: string) =>
  getSummary(`${ENDPOINTS.WORKLOG}/user/${userId}/summary`);

// * COORDINATOR only: entries of every user waiting for review
export const getPendingWorkLogs = (params: PageParams) =>
  getPage<PendingWorkLog>(`${ENDPOINTS.WORKLOG}/pending`, "worklog", params);

export const createWorkLog = async (workLogData: CreateWorkLogDTO): Promise<WorkLog> => {
  const response = await api.post(`${ENDPOINTS.WORKLOG}/create`, workLogData);
  return response.data?.worklog ?? response.data;
};

export const deleteWorklog = async (id: string): Promise<void> => {
  await api.delete(`${ENDPOINTS.WORKLOG}/${id}`);
};

// * COORDINATOR only: approve or reject a worklog entry
export const updateWorklogStatus = async (
  id: string,
  status: "pending" | "approved" | "rejected"
): Promise<void> => {
  await api.patch(`${ENDPOINTS.WORKLOG}/${id}/status`, { status });
};

export const updateWorklog = async (id: string, worklogData: UpdateWorkLogDTO): Promise<void> => {
  await api.put(`${ENDPOINTS.WORKLOG}/${id}`, worklogData);
};
