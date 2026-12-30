import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { isNotFound } from "@/lib/apiError";
import { getProject, getProjectItems, getProjects } from "@/services/projectService";
import { Page } from "@/types/pagination";
import {
  Project,
  ProjectDetails,
  ProjectFilters,
  ProjectItem,
  ProjectItemFilters,
  ProjectItemKind,
} from "@/types/project";

/** COORDINATOR ve todos; los demás, en los que participan o de los que son responsables. */
export const useProjects = (filters: ProjectFilters) => {
  return useQuery<Page<Project>, Error>({
    queryKey: ["projects", "list", filters],
    queryFn: () => getProjects(filters),
    placeholderData: keepPreviousData,
  });
};

export const useProject = (id: string) => {
  return useQuery<ProjectDetails, Error>({
    queryKey: ["projects", "detail", id],
    queryFn: () => getProject(id),
    // Si no existe o no se participa en él, repetir la petición no cambia nada
    retry: (failures, error) => !isNotFound(error) && failures < 3,
  });
};

export const useProjectItems = (id: string, kind: ProjectItemKind, filters: ProjectItemFilters) => {
  return useQuery<Page<ProjectItem>, Error>({
    queryKey: ["projects", "detail", id, kind, filters],
    queryFn: () => getProjectItems(id, kind, filters),
    placeholderData: keepPreviousData,
  });
};

/** Lo que se le puede añadir. Solo para quien gestiona el proyecto. */
export const useAvailableProjectItems = (id: string, kind: ProjectItemKind, filters: ProjectItemFilters) => {
  return useQuery<Page<ProjectItem>, Error>({
    queryKey: ["projects", "detail", id, kind, "available", filters],
    queryFn: () => getProjectItems(id, kind, filters, true),
    placeholderData: keepPreviousData,
  });
};
