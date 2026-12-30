// contexts/AuthContext.tsx
import { Auth, Tokens } from '@/types/auth';
import { User } from '@/types/user';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { logoutUser } from '@/services/authService';
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  onSessionExpired,
  saveSession,
  setStoredUser,
  setTokens,
} from '@/lib/session';
import { toast } from '@/hooks/use-toast';
import { t } from '@/i18n';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (auth: Auth, remember?: boolean) => void;
  logout: () => Promise<void>;
  /** Tras cambiar la contraseña, la API da tokens nuevos a esta sesión. */
  updateTokens: (tokens: Tokens) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Una sesión sin token o sin usuario legible no sirve: se pide iniciar sesión.
const restoreUser = (): User | null => (getAccessToken() ? getStoredUser() : null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(restoreUser);

  useEffect(
    () =>
      onSessionExpired(() => {
        setUser(null);
        queryClient.clear();
        toast({
          title: t("Session expired"),
          description: t("Please sign in again."),
          variant: 'destructive',
        });
      }),
    [queryClient]
  );

  const login = useCallback(
    (auth: Auth, remember = true) => {
      // La caché puede tener datos de otro usuario
      queryClient.clear();
      saveSession(auth, remember);
      setUser(auth.user);
    },
    [queryClient]
  );

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) await logoutUser(refreshToken);
    } catch (error) {
      // Cerrar la sesión local no puede depender de que la API responda
      console.error('Could not revoke the session on the server:', error);
    } finally {
      clearSession();
      queryClient.clear();
      setUser(null);
    }
  }, [queryClient]);

  const updateTokens = useCallback(
    (tokens: Tokens) => {
      const updated = { ...user, mustChangePassword: false };
      setTokens(tokens);
      setStoredUser(updated);
      setUser(updated);
    },
    [user]
  );

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, logout, updateTokens }),
    [user, login, logout, updateTokens]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de AuthProvider');
  }
  return context;
};
