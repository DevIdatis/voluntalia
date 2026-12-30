import api from "@/api/axios";
import { ENDPOINTS } from "@/api/endpoints";
import { getPage } from "@/api/getPage";
import { Page } from "@/types/pagination";
import {
  Project,
  ProjectActivity,
  ProjectDetails,
  ProjectFilters,
  ProjectItem,
  ProjectItemFilters,
  ProjectItemKind,
  ProjectPerson,
  SaveProjectDTO,
} from "@/types/project";

export const getProjects = (filters: ProjectFilters) =>
  getPage<Project>(ENDPOINTS.PROJECTS, "projects", filters);

export const getProject = async (id: string): Promise<ProjectDetails> => {
  const { data } = await api.get<{ project: ProjectDetails }>(`${ENDPOINTS.PROJECTS}/${id}`);
  return data.project;
};

export const createProject = async (project: SaveProjectDTO): Promise<ProjectDetails> => {
  const { data } = await api.post<{ project: ProjectDetails }>(`${ENDPOINTS.PROJECTS}/create`, project);
  return data.project;
};

export const updateProject = async (id: string, project: SaveProjectDTO): Promise<ProjectDetails> => {
  const { data } = await api.put<{ project: ProjectDetails }>(`${ENDPOINTS.PROJECTS}/${id}`, project);
  return data.project;
};

export const deleteProject = async (id: string): Promise<void> => {
  await api.delete(`${ENDPOINTS.PROJECTS}/${id}`);
};

/** Las personas o las actividades del proyecto o, con `available`, las que se le pueden añadir. */
export const getProjectItems = async (
  id: string,
  kind: ProjectItemKind,
  filters: ProjectItemFilters,
  available = false
): Promise<Page<ProjectItem>> => {
  const url = `${ENDPOINTS.PROJECTS}/${id}/${kind}${available ? "/available" : ""}`;
  if (kind === "volunteers") return getPage<ProjectPerson>(url, kind, filters);
  const { items, pagination } = await getPage<ProjectActivity>(url, kind, filters);
  return { items: items.map(({ id, title, date }) => ({ id, name: title, date })), pagination };
};

export const addProjectItem = async (id: string, kind: ProjectItemKind, itemId: string): Promise<void> => {
  await api.post(
    `${ENDPOINTS.PROJECTS}/${id}/${kind}`,
    kind === "volunteers" ? { volunteerId: itemId } : { activityId: itemId }
  );
};

export const removeProjectItem = async (id: string, kind: ProjectItemKind, itemId: string): Promise<void> => {
  await api.delete(`${ENDPOINTS.PROJECTS}/${id}/${kind}/${itemId}`);
};
