import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUpdateWorklogStatus } from "@/hooks/workLog/useUpdateWorklogStatus";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/apiError";
import { t } from "@/i18n";

interface ReviewHoursButtonsProps {
  entryId: string;
  /** Identifica la entrada para los lectores de pantalla. */
  label: string;
}

/** Solo COORDINATOR: aprueba o rechaza una entrada de horas. */
export const ReviewHoursButtons: React.FC<ReviewHoursButtonsProps> = ({ entryId, label }) => {
  const { toast } = useToast();
  const updateStatus = useUpdateWorklogStatus();

  const handleReview = async (status: "approved" | "rejected") => {
    try {
      await updateStatus.mutateAsync({ id: entryId, status });
      toast({ title: status === "approved" ? t("Hours approved") : t("Hours rejected") });
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Could not update the entry.")),
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex items-center space-x-1 ml-2">
      <Button
        variant="ghost"
        size="sm"
        className="text-soft-green hover:text-soft-green"
        disabled={updateStatus.isPending}
        onClick={() => handleReview("approved")}
        aria-label={t("Approve {name}", { name: label })}
      >
        <Check className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="text-destructive hover:text-destructive"
        disabled={updateStatus.isPending}
        onClick={() => handleReview("rejected")}
        aria-label={t("Reject {name}", { name: label })}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
};
