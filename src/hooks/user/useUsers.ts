import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getUsers, getUserSummary } from "@/services/userService";
import { Page } from "@/types/pagination";
import { User, UserFilters, UserSummary } from "@/types/user";

/** Solo COORDINATOR. */
export const useUsers = (filters: UserFilters) => {
  return useQuery<Page<User>, Error>({
    queryKey: ["users", "list", filters],
    queryFn: () => getUsers(filters),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60, // 1 min de cache
  });
};

/** Solo COORDINATOR: usuarios activos cuyo nombre contiene un texto. Sin texto no busca. */
export const useUserSearch = (name: string | undefined, pageSize: number) => {
  return useQuery<Page<User>, Error>({
    queryKey: ["users", "search", name, pageSize],
    queryFn: () => getUsers({ name, status: "active", pageSize }),
    enabled: !!name,
    staleTime: 1000 * 60,
  });
};

/** Solo COORDINATOR. */
export const useUserSummary = () => {
  return useQuery<UserSummary, Error>({
    queryKey: ["users", "summary"],
    queryFn: getUserSummary,
    staleTime: 1000 * 60,
  });
};
