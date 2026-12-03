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
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
  const action = isActive ? t("volunteers.modal.edit.status.deactive") : t("volunteers.modal.edit.status.active");
  const actionCapitalized = isActive ? t('common.deactivated') : t('common.activate');
  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{actionCapitalized} {t('common.volunteer')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("volunteers.modal.edit.status.warning")} {action} <strong>{volunteerName}</strong>?{' '}
            {isActive
              ? t("volunteers.modal.edit.status.activate")
              : t("volunteers.modal.edit.status.deactivate")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel} disabled={isLoading}>
            {t('common.cancel')}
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
            {isLoading
              ? `${actionCapitalized.slice(0, -1)}ing...`
              : actionCapitalized}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
