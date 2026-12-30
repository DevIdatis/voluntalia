import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setResourceRestricted } from "@/services/resourceService";
import { Resource } from "@/types/resource";

export const useSetResourceRestricted = () => {
  const queryClient = useQueryClient();

  return useMutation<Resource, Error, { id: string; restricted: boolean }>({
    mutationFn: ({ id, restricted }) => setResourceRestricted(id, restricted),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources"] });
    },
  });
};
