import { useActivities, useActivitySummary } from '@/hooks/activity/useActivities';
import { useCreateActivity } from '@/hooks/activity/useCreateActivity';
import { useUpdateActivity } from '@/hooks/activity/useUpdateActivity';
import { useDeleteActivity } from '@/hooks/activity/useDeleteActivity';
import { useListState } from '@/hooks/common/useListState';
import { useModal } from '@/hooks/common/useModal';
import { useFormData } from '@/hooks/common/useFormData';
import { useConfirmDialog } from '@/hooks/common/useConfirmDialog';
import { useToast } from '@/hooks/use-toast';
import { getApiErrorMessage } from '@/lib/apiError';
import { ActivityTask } from '@/types/activity';
import { Calendar, CheckCircle, FileText } from 'lucide-react';
import { t } from '@/i18n';

const ACTIVITIES_PER_PAGE = 8;

interface ActivityFormData {
  name: string;
  description: string;
  date: string;
}

const initialFormData: ActivityFormData = {
  name: '',
  description: '',
  date: '',
};

export const useActivitiesPage = () => {
  const { toast } = useToast();

  // Data hooks
  const { searchTerm, setSearchTerm, search, page, setPage } = useListState();
  const { data, isLoading, error } = useActivities({ search, page, pageSize: ACTIVITIES_PER_PAGE });
  const { data: summary } = useActivitySummary();
  const createActivity = useCreateActivity();
  const updateActivity = useUpdateActivity();
  const deleteActivity = useDeleteActivity();

  // Modals
  const createModal = useModal();
  const editModal = useModal<ActivityTask>();
  const confirmDialog = useConfirmDialog();
  const showVolunteersModal = useModal<ActivityTask>();

  // Form handling
  const validateForm = (data: ActivityFormData) => {
    const errors: Record<string, string> = {};
    if (!data.name.trim()) {
      errors.name = t("Activity name is required");
    }
    if (!data.date) {
      errors.date = t("Date is required");
    }
    return Object.keys(errors).length > 0 ? errors : null;
  };

  const form = useFormData({
    initialValues: initialFormData,
    validate: validateForm,
  });

  const stats = [
    {
      key: 'total',
      label: t("Total Activities"),
      value: summary?.total ?? '—',
      icon: FileText,
      color: 'text-primary',
    },
    {
      key: 'filtered',
      label: t("Filtered Results"),
      value: data?.pagination.total ?? '—',
      icon: CheckCircle,
      color: 'text-primary',
    },
    {
      key: 'upcoming',
      label: t("Upcoming Activities"),
      value: summary?.upcoming ?? '—',
      icon: Calendar,
      color: 'text-primary',
    },
  ];

  // Actions
  const getPayload = () => ({
    title: form.formData.name.trim(),
    description: form.formData.description.trim(),
    date: form.formData.date,
  });

  const handleCreate = async () => {
    if (!form.validateForm()) return;

    try {
      await createActivity.mutateAsync(getPayload());

      createModal.closeModal();
      form.resetForm();
      toast({
        title: t("Success"),
        description: t("Activity created successfully"),
      });
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to create activity")),
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (activity: ActivityTask) => {
    form.updateFormData({
      name: activity.title,
      description: activity.description || '',
      date: activity.date || '',
    });
    editModal.openModal(activity);
  };

  const handleUpdate = async () => {
    if (!editModal.data || !form.validateForm()) return;

    try {
      await updateActivity.mutateAsync({
        id: editModal.data.id,
        data: getPayload(),
      });

      editModal.closeModal();
      form.resetForm();
      toast({
        title: t("Success"),
        description: t("Activity updated successfully"),
      });
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to update activity")),
        variant: 'destructive',
      });
    }
  };

  const handleDelete = (activity: ActivityTask) => {
    confirmDialog.showDialog({
      title: t("Delete Activity"),
      description: t("Are you sure you want to delete \"{name}\"? This action cannot be undone.", { name: activity.title }),
      confirmText: t("Delete"),
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await deleteActivity.mutateAsync(activity.id);
          toast({
            title: t("Success"),
            description: t("Activity deleted successfully"),
          });
        } catch (error) {
          toast({
            title: t("Error"),
            description: getApiErrorMessage(error, t("Failed to delete activity")),
            variant: 'destructive',
          });
        }
      },
    });
  };

  const handleModalClose = () => {
    form.resetForm();
  };

  const handleShowVolunteers = (activity: ActivityTask) => {
    showVolunteersModal.openModal(activity);
  };

  return {
    // Data
    activities: data?.items ?? [],
    isLoading,
    error,
    stats,

    // Search and pagination
    searchTerm,
    setSearchTerm,
    pagination: data?.pagination,
    setPage,

    // Modals
    createModal,
    editModal,
    confirmDialog,
    showVolunteersModal,

    // Form
    form,

    // Actions
    handleCreate,
    handleEdit,
    handleUpdate,
    handleDelete,
    handleModalClose,
    handleShowVolunteers,

    // Loading states
    isCreating: createActivity.isPending,
    isUpdating: updateActivity.isPending,
    isDeleting: deleteActivity.isPending,
  };
};
