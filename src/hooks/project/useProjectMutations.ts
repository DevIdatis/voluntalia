import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  addProjectItem,
  createProject,
  deleteProject,
  removeProjectItem,
  updateProject,
} from "@/services/projectService";
import { ProjectDetails, ProjectItemKind, SaveProjectDTO } from "@/types/project";

/** Crea un proyecto o, con `id`, cambia uno que ya existe. */
export const useSaveProject = (id?: string) => {
  const queryClient = useQueryClient();

  return useMutation<ProjectDetails, Error, SaveProjectDTO>({
    mutationFn: (project) => (id ? updateProject(id, project) : createProject(project)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: deleteProject,
    // El detalle no se vuelve a pedir: ya no existe
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects", "list"] }),
  });
};

export const useAddProjectItem = (id: string, kind: ProjectItemKind) => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (itemId) => addProjectItem(id, kind, itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });
};

export const useRemoveProjectItem = (id: string, kind: ProjectItemKind) => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: (itemId) => removeProjectItem(id, kind, itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects"] }),
  });
};
