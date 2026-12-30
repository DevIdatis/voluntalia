import api from '@/api/axios';
import { ENDPOINTS } from '@/api/endpoints';
import { getPage } from '@/api/getPage';
import { CreateUserDTO, UpdateUserDTO, User, UserFilters, UserSummary } from '@/types/user';

// El interceptor de axios ya convierte a/desde camelCase.
export const getUsers = (filters: UserFilters) => getPage<User>(ENDPOINTS.USERS, 'users', filters);

export const getUserSummary = async (): Promise<UserSummary> => {
  const response = await api.get<{ summary: UserSummary }>(`${ENDPOINTS.USERS}/summary`);
  return response.data.summary;
};

export const getCurrentUser = async (): Promise<{ user: User }> => {
  const response = await api.get(ENDPOINTS.ME);
  const user = response.data?.user ?? response.data;
  return { user };
};

export const createUser = async (user: CreateUserDTO): Promise<User> => {
  const response = await api.post<{ user: User }>(ENDPOINTS.REGISTER, user);
  return response.data.user;
};

export const updateUser = async (
  id: string,
  userData: UpdateUserDTO
): Promise<User> => {
  const response = await api.put<{ user: User }>(
    `${ENDPOINTS.USERS}/${id}`,
    userData
  );
  return response.data.user;
};

export const updateMyProfile = async (userData: UpdateUserDTO): Promise<User> => {
  const response = await api.put<{ user: User }>(ENDPOINTS.MY_PROFILE, userData);
  return response.data.user;
};

export const toggleUserStatus = async (id: string): Promise<User> => {
  const response = await api.patch(`${ENDPOINTS.USERS}/${id}/toggle-status`);
  return response.data?.user ?? response.data;
};
