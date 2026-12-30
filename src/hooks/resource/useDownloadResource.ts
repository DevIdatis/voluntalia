import { useMutation, useQueryClient } from '@tanstack/react-query';
import { downloadDocument } from '@/services/resourceService';
import { useToast } from '@/hooks/use-toast';
import { t } from '@/i18n';

export default function useDownloadResource() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: downloadDocument, 
    onMutate: (resource) => {
      toast({
        title: t("Download Started"),
        description: t("Downloading \"{name}\"...", { name: resource.filename }),
      });
    },
    onSuccess: (_, resource) => {
      toast({
        title: t("Download Complete"),
        description: t("\"{name}\" downloaded successfully.", { name: resource.filename }),
      });
      queryClient.invalidateQueries({ queryKey: ["resources"] });
    },
    onError: (_, resource) => {
      toast({
        title: t("Download Failed"),
        description: t("Could not download \"{name}\".", { name: resource.filename }),
        variant: 'destructive',
      });
    },
  });
}