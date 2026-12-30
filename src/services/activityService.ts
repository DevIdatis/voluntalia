import api from '@/api/axios';
import { ENDPOINTS } from '@/api/endpoints';
import { getPage } from '@/api/getPage';
import { ActivityFilters, ActivitySummary, ActivityTask, SaveActivityDTO } from '@/types/activity';

export const getActivities = (filters: ActivityFilters) =>
  getPage<ActivityTask>(ENDPOINTS.ACTIVITIES, 'activities', filters);

export const getActivitySummary = async (): Promise<ActivitySummary> => {
  const response = await api.get<{ summary: ActivitySummary }>(`${ENDPOINTS.ACTIVITIES}/summary`);
  return response.data.summary;
};

export const createActivity = async (
  activity: SaveActivityDTO
): Promise<ActivityTask> => {
  const response = await api.post<{ activity: ActivityTask }>(
    `${ENDPOINTS.ACTIVITIES}/create`,
    activity
  );
  return response.data.activity;
};

export const updateActivity = async (
  id: string,
  activity: Partial<SaveActivityDTO>
): Promise<ActivityTask> => {
  const response = await api.put<{ activity: ActivityTask }>(
    `${ENDPOINTS.ACTIVITIES}/${id}`,
    activity
  );
  return response.data.activity;
};

export const deleteActivity = async (id: string): Promise<void> => {
  await api.delete(`${ENDPOINTS.ACTIVITIES}/${id}`);
};

export const assignActivity = async (
  activityId: string,
  userId: string
): Promise<void> => {
  await api.post(`${ENDPOINTS.ACTIVITIES}/${activityId}/assign`, {
    volunteer_id: userId,
  });
};

export const unassignActivity = async (
  activityId: string,
  userId: string
): Promise<void> => {
  await api.post(`${ENDPOINTS.ACTIVITIES}/${activityId}/unassign`, {
    volunteer_id: userId,
  });
};
