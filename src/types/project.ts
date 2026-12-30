import { PageParams } from "./pagination";

export const PROJECT_STATUSES = ["planned", "active", "completed", "cancelled"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface ProjectPerson {
  id: string;
  name: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  startDate: string | null; // YYYY-MM-DD
  endDate: string | null;
  /** La persona responsable. */
  manager: ProjectPerson | null;
  totalVolunteers: number;
  totalActivities: number;
  /** Si quien lo pide puede cambiarlo: coordinación o su responsable. */
  canManage: boolean;
}

export interface ProjectDetails extends Project {
  approvedHours: number;
  pendingHours: number;
}

export interface ProjectActivity {
  id: string;
  title: string;
  description: string | null;
  date: string;
}

export interface ProjectFilters extends PageParams {
  search?: string;
  status?: ProjectStatus;
}

export interface SaveProjectDTO {
  name: string;
  description: string | null;
  status: ProjectStatus;
  startDate: string | null;
  endDate: string | null;
  /** Solo COORDINATOR. */
  managerId?: string | null;
}

/** Lo que se añade a un proyecto y se quita de él. */
export type ProjectItemKind = "volunteers" | "activities";

export interface ProjectItem {
  id: string;
  name: string;
  /** Solo en las actividades. */
  date?: string;
}

export interface ProjectItemFilters extends PageParams {
  search?: string;
}
