import { useMutation, useQueryClient } from '@tanstack/react-query';
import { downloadDocument } from '@/services/resourceService';
import { useToast } from '@/hooks/use-toast';

export default function useDownloadResource() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: downloadDocument, 
    onMutate: (resource) => {
      toast({
        title: 'Download Started',
        description: `Downloading "${resource.filename}"...`,
      });
    },
    onSuccess: (_, resource) => {
      toast({
        title: 'Download Complete',
        description: `"${resource.filename}" downloaded successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["resources"] });
    },
    onError: (_, resource) => {
      toast({
        title: 'Download Failed',
        description: `Could not download "${resource.filename}".`,
        variant: 'destructive',
      });
    },
  });
}