import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { t } from '@/i18n';

interface ConfirmDeactivateDialogProps {
  open: boolean;
  volunteerName: string;
  isActive: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const ConfirmDeactivateDialog: React.FC<
  ConfirmDeactivateDialogProps
> = ({ open, volunteerName, isActive, onConfirm, onCancel, isLoading }) => {

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{isActive ? t("Deactivate Volunteer") : t("Activate Volunteer")}</AlertDialogTitle>
          <AlertDialogDescription>
            {isActive
              ? t("Are you sure you want to deactivate {name}?", { name: volunteerName })
              : t("Are you sure you want to activate {name}?", { name: volunteerName })}{' '}
            {isActive
              ? t("They will lose access immediately, but their data will be preserved.")
              : t("They will be marked as active and can participate in activities again.")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel} disabled={isLoading}>
            {t("Cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className={
              isActive
                ? 'bg-destructive hover:bg-destructive/90'
                : 'bg-soft-green hover:bg-soft-green/90 text-white'
            }
          >
            {isActive
              ? isLoading ? t("Deactivating...") : t("Deactivate")
              : isLoading ? t("Activating...") : t("Activate")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
