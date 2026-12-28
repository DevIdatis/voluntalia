import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateMyProfile } from "@/services/userService";
import { UpdateUserDTO, User } from "@/types/user";

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation<User, Error, UpdateUserDTO>({
    mutationFn: updateMyProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};
