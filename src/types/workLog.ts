import { ActivityTask } from "./activity";
import { PageParams } from "./pagination";

// Interface principal
export interface WorkLog {
  id: string;
  weekStart: string;
  hours: number;
  notes: string;
  status?: string;
  activityTitle?: string;
  activity: ActivityTask | null;
}

/** Entrada por revisar, con quien la registró. */
export interface PendingWorkLog extends WorkLog {
  user: { id: string; name: string };
}

export interface CreateWorkLogDTO{
  weekStart: string;
  hours: number;
  notes: string;
  activity: ActivityTask | null;
}

export type UpdateWorkLogDTO = Partial<CreateWorkLogDTO>

export interface WorkLogFilters extends PageParams {
  search?: string;
  status?: string;
  /** Primero las últimas registradas (por defecto) o las de la semana más reciente. */
  sort?: "created" | "week";
}

/** Las rechazadas no cuentan en el total ni en el mes. */
export interface WorkLogSummary {
  entries: number;
  totalHours: number;
  approvedHours: number;
  pendingHours: number;
  hoursThisMonth: number;
}

export interface WorkLogWeek {
  weekStart: string;
  /** Las que cuentan para el tope semanal. */
  hours: number;
}
