import { PageParams } from './pagination';

export interface ActivityTask {
  id: string;
  title: string;
  description?: string;
  date: string | null; // YYYY-MM-DD
  totalVolunteers?: number;
  volunteers?: VolunteersByActivity[];
}

export interface VolunteersByActivity {
  id: string;
  name: string;
  email: string;
}

export interface ActivityFilters extends PageParams {
  search?: string;
  /** Solo las de esa fecha en adelante, de la más próxima a la más lejana. */
  upcomingFrom?: string;
  /** Solo COORDINATOR: las que esa persona no tiene asignadas. */
  unassignedTo?: string;
}

export interface ActivitySummary {
  total: number;
  upcoming: number;
}

export interface SaveActivityDTO {
  title: string;
  description: string;
  date: string;
}
