import { useActivities } from '@/hooks/activity/useActivities';
import { useCreateActivity } from '@/hooks/activity/useCreateActivity';
import { useUpdateActivity } from '@/hooks/activity/useUpdateActivity';
import { useDeleteActivity } from '@/hooks/activity/useDeleteActivity';
import { useSearchAndFilter } from '@/hooks/common/useSearchAndFilter';
import { useModal } from '@/hooks/common/useModal';
import { useFormData } from '@/hooks/common/useFormData';
import { useStats } from '@/hooks/common/useStats';
import { useConfirmDialog } from '@/hooks/common/useConfirmDialog';
import { useToast } from '@/hooks/use-toast';
import { getApiErrorMessage } from '@/lib/apiError';
import { todayISO } from '@/lib/formatDate';
import { ActivityTask } from '@/types/activity';
import { Calendar, CheckCircle, FileText } from 'lucide-react';
import { t } from '@/i18n';

const ACTIVITIES_PER_PAGE = 8;
const SEARCH_FIELDS: (keyof ActivityTask)[] = ['title', 'description'];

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
  const { data: activities = [], isLoading, error } = useActivities();
  const createActivity = useCreateActivity();
  const updateActivity = useUpdateActivity();
  const deleteActivity = useDeleteActivity();

  // Search and filtering
  const searchAndFilter = useSearchAndFilter({
    data: activities,
    searchFields: SEARCH_FIELDS,
    itemsPerPage: ACTIVITIES_PER_PAGE,
  });

  //Recalculate pagination for final filtered data
  const totalFinalItems = searchAndFilter.filteredData.length;
  const totalFinalPages = Math.ceil(totalFinalItems / ACTIVITIES_PER_PAGE);
  // Al borrar o filtrar puede quedar una página menos
  const currentPage = Math.min(
    searchAndFilter.currentPage,
    Math.max(1, totalFinalPages)
  );
  const startIndex = (currentPage - 1) * ACTIVITIES_PER_PAGE;
  const finalPaginatedActivities = searchAndFilter.filteredData.slice(
    startIndex,
    startIndex + ACTIVITIES_PER_PAGE
  );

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

  // Stats configuration
  const statsConfig = [
    {
      key: 'total',
      label: t("Total Activities"),
      calculate: (data: ActivityTask[]) => data.length,
      icon: FileText,
      color: 'text-primary',
    },
    {
      key: 'filtered',
      label: t("Filtered Results"),
      calculate: () => searchAndFilter.filteredData.length,
      icon: CheckCircle,
      color: 'text-primary',
    },
    {
      key: 'upcoming',
      label: t("Upcoming Activities"),
      calculate: (data: ActivityTask[]) =>
        data.filter((a) => a.date >= todayISO()).length,
      icon: Calendar,
      color: 'text-primary',
    },
  ];

  const { stats } = useStats(activities, statsConfig);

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
    activities,
    isLoading,
    error,
    stats,

    // Search and filter
    searchAndFilter,

    // Pagination
    data: finalPaginatedActivities,
    totalItems: totalFinalItems,
    totalPages: totalFinalPages,
    currentPage,
    startIndex,
    setCurrentPage: searchAndFilter.setCurrentPage,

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
