import { ActivityTask } from './activity';
import { Skill } from './skill';
import { PageParams } from './pagination';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  role?: string;
  isActive: boolean;
  mustChangePassword?: boolean;
  volunteerActivities?: ActivityTask[] | null;
  skills?: Skill[];
  totalWorkHours?: number | null;
  createdAt: string;
}

export interface CreateUserDTO {
  name: string;
  email: string;
  password: string;
  country: string;
  city: string;
  phone?: string;
  role?: string;
  skills?: string[]; // ids
}

export interface UpdateUserDTO {
  name?: string;
  phone?: string;
  country?: string;
  city?: string;
  skills?: string[]; // ids; sustituye la lista completa
  // Solo un COORDINATOR, y no en su propia cuenta
  email?: string;
  role?: string;
}

export interface UserFilters extends PageParams {
  /** En el nombre, el correo y las habilidades. */
  search?: string;
  /** Solo en el nombre. */
  name?: string;
  status?: string;
  role?: string;
  // Los rangos excluyen el mínimo e incluyen el máximo
  hoursOver?: number;
  hoursUpTo?: number;
  eventsOver?: number;
  eventsUpTo?: number;
  joinedFrom?: string;
  joinedBefore?: string;
}

/** Cifras de los voluntarios, y años en los que se ha unido alguien, del más reciente al más antiguo. */
export interface UserSummary {
  total: number;
  active: number;
  newThisMonth: number;
  joinYears: number[];
}
