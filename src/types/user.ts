import { ActivityTask } from './activity';
import { Skill } from './skill';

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

export interface UserResponse {
  users: User[];
}
