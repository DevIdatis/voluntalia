import { useQuery } from "@tanstack/react-query";
import { getUsers } from "@/services/userService";
import { User } from "@/types/user";

// La API solo da la lista a los coordinadores: enabled evita pedirla sin permiso
export const useUsers = (enabled = true) => {
  return useQuery<User[], Error>({
    queryKey: ["users"],
    queryFn: getUsers,
    enabled,
    staleTime: 1000 * 60, // 1 min de cache
  });
};
