import api from "@/api/axios";
import { ENDPOINTS } from "@/api/endpoints";
import { Auth, Tokens } from "@/types/auth";

interface LoginPayload {
  email: string;
  password: string;
}

interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const loginUser = async ({ email, password }: LoginPayload): Promise<Auth> => {
  // El interceptor de axios ya devuelve response.data en camelCase.
  const response = await api.post<Auth>(ENDPOINTS.LOGIN, { email, password });
  return response.data;
};

export const logoutUser = async (refreshToken: string): Promise<void> => {
  await api.post(ENDPOINTS.LOGOUT, { refreshToken }, { timeout: 5000 });
};

/** Cierra las demás sesiones y devuelve los tokens con los que sigue esta. */
export const changePassword = async (payload: ChangePasswordPayload): Promise<Tokens> => {
  const response = await api.put<Tokens>(ENDPOINTS.CHANGE_PASSWORD, payload);
  return response.data;
};

export const requestPasswordReset = async (email: string): Promise<void> => {
  await api.post(ENDPOINTS.FORGOT_PASSWORD, { email });
};

export const resetPassword = async ({
  token,
  newPassword,
}: ResetPasswordPayload): Promise<void> => {
  await api.post(ENDPOINTS.RESET_PASSWORD, {
    token: token.trim(),
    newPassword,
  });
};
