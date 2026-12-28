// hooks/useUploadResource.ts
import { useMutation, UseMutationResult, useQueryClient } from '@tanstack/react-query';
import { CreateResourceWithFileDTO, Resource } from '@/types/resource';
import { uploadResourceWithFile } from '@/services/resourceService';

type UploadVariables = CreateResourceWithFileDTO & {
  onProgress?: (percentage: number) => void;
};

export const useUploadResource = (): UseMutationResult<
  Resource,
  Error,
  UploadVariables
> => {
  const queryClient = useQueryClient();

  return useMutation<Resource, Error, UploadVariables>({
    mutationFn: ({ onProgress, ...resource }) =>
      uploadResourceWithFile(resource, onProgress),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resources'] });
    },
  });
};