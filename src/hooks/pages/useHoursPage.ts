import { useState } from "react";
import { useWorkLog } from "@/hooks/workLog/useWorkLog";
import { useCreateWorkLog } from "@/hooks/workLog/useCreateWorkLog";
import { useDeleteWorklog } from "@/hooks/workLog/useDeleteWorkLog";
import { useUpdateWorklog } from "@/hooks/workLog/useUpdateWorkLog";
import { useCurrentUser } from "@/hooks/user/useCurrentUser";
import { useSearchAndFilter } from "@/hooks/common/useSearchAndFilter";
import { useModal } from "@/hooks/common/useModal";
import { useFormData } from "@/hooks/common/useFormData";
import { useConfirmDialog } from "@/hooks/common/useConfirmDialog";
import { useStats } from "@/hooks/common/useStats";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate, todayISO } from "@/lib/formatDate";
import { getHoursLeft, weekEndOf, weekStartOf } from "@/lib/weeklyHours";
import { WorkLog, CreateWorkLogDTO } from "@/types/workLog";
import { ActivityTask } from '@/types/activity';
import { Clock, Award, Calendar } from "lucide-react";
import { t, tHours } from "@/i18n";

interface HoursFormData {
  date: string;
  hours: string;
  activity: ActivityTask | null;
  description: string;
}

const SEARCH_FIELDS: (keyof WorkLog)[] = ["notes"];

const initialFormData: HoursFormData = {
  date: "",
  hours: "",
  activity: null,
  description: ""
};

export const useHoursPage = () => {
  const { toast } = useToast();
  const [editingEntry, setEditingEntry] = useState<WorkLog | null>(null);
  
  // Data hooks
  const { data: worklog = [], isLoading, error } = useWorkLog();
  const createWorkLogMutation = useCreateWorkLog();
  const { data: user } = useCurrentUser();
  const deleteWorklog = useDeleteWorklog();
  const updateWorklog = useUpdateWorklog();
  
  const assigned: ActivityTask[] = user?.user.volunteerActivities ?? [];
  // Al editar, la entrada conserva su actividad aunque ya no esté asignada
  const ownActivity = editingEntry?.activity;
  const activities =
    ownActivity && !assigned.some((activity) => activity.id === ownActivity.id)
      ? [...assigned, ownActivity]
      : assigned;
  const lastDay = weekEndOf(todayISO());

  // Search and filtering
  const searchAndFilter = useSearchAndFilter({
    data: worklog,
    searchFields: SEARCH_FIELDS,
    itemsPerPage: 10
  });

  // Modal
  const logHoursModal = useModal();
  const confirmDialog = useConfirmDialog();

  // Form handling
  const validateForm = (data: HoursFormData) => {
    const errors: Record<string, string> = {};
    if (!data.date) {
      errors.date = t("Date is required");
    } else if (data.date > lastDay) {
      errors.date = t("Future weeks are not allowed");
    }
    const hours = Number(data.hours);
    if (!data.hours) {
      errors.hours = t("Hours is required");
    } else if (!(hours > 0)) {
      errors.hours = t("Hours must be greater than 0");
    } else if (data.date) {
      const left = getHoursLeft(worklog, data.date, editingEntry);
      if (hours > left) {
        errors.hours = t("Hours cannot exceed the {name} available that week", { name: left });
      }
    }
    if (!data.description.trim()) {
      errors.description = t("Description is required");
    }
    return Object.keys(errors).length > 0 ? errors : null;
  };

  const form = useFormData({
    initialValues: initialFormData,
    validate: validateForm
  });

  const week = form.formData.date && {
    start: weekStartOf(form.formData.date),
    hoursLeft: getHoursLeft(worklog, form.formData.date, editingEntry),
  };

  // Stats configuration
  const totalHours = worklog.filter(e => e.status !== "rejected").reduce((sum, entry) => sum + (entry.hours || 0), 0);
  const approvedHours = worklog.filter(e => e.status === "approved").reduce((sum, entry) => sum + (entry.hours || 0), 0);
  const pendingHours = worklog.filter(e => e.status === "pending").reduce((sum, entry) => sum + (entry.hours || 0), 0);

  const statsConfig = [
    {
      key: 'total',
      label: t("Total Hours"),
      calculate: () => totalHours,
      icon: Clock,
      color: 'text-primary'
    },
    {
      key: 'approved',
      label: t("Approved Hours"),
      calculate: () => approvedHours,
      icon: Award,
      color: 'text-soft-green'
    },
    {
      key: 'pending',
      label: t("Pending Hours"),
      calculate: () => pendingHours,
      icon: Clock,
      color: 'text-warm-accent'
    },
    {
      key: 'entries',
      label: t("Total Entries"),
      calculate: (data: WorkLog[]) => data.length,
      icon: Calendar,
      color: 'text-destructive'
    }
  ];

  const { stats } = useStats(worklog, statsConfig);

  // Filter options
  const filterOptions = [
    { value: "all", label: t("All Status") },
    { value: "approved", label: t("Approved") },
    { value: "pending", label: t("Pending") },
    { value: "rejected", label: t("Rejected") }
  ];

  // Actions
  const handleSubmitHours = async () => {
    if (!form.validateForm()) return;

    try {
      const newWorkLog: CreateWorkLogDTO = {
        weekStart: weekStartOf(form.formData.date),
        hours: Number(form.formData.hours),
        notes: form.formData.description,
        activity: form.formData.activity
      };

      if (editingEntry !== null) {
        await updateWorklog.mutateAsync({ id: editingEntry.id, data: newWorkLog });
      } else {
        await createWorkLogMutation.mutateAsync(newWorkLog);
      }

      toast({
        title: editingEntry ? t("Hours Updated") : t("Hours Logged"),
        description: editingEntry
          ? t("Your hours have been updated successfully.")
          : t("Your hours have been logged successfully.")
      });

      closeForm();
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to save hours. Please try again.")),
        variant: "destructive"
      });
    }
  };

  const handleLogHours = () => {
    setEditingEntry(null);
    form.resetForm();
    form.updateFormData({ date: todayISO() });
    logHoursModal.openModal();
  };

  const closeForm = () => {
    logHoursModal.closeModal();
    form.resetForm();
    setEditingEntry(null);
  };

  const handleEditEntry = (entry: WorkLog) => {
    setEditingEntry(entry);
    form.updateFormData({
      date: entry.weekStart,
      hours: entry.hours?.toString() || "",
      activity: entry.activity,
      description: entry.notes ?? ""
    });
    logHoursModal.openModal();
  };

  const handleDeleteEntry = (entry: WorkLog) => {
    confirmDialog.showDialog({
      title: t("Delete Hours"),
      description: t("Are you sure you want to delete this entry ({hours}, {date})? This action cannot be undone.", {
        hours: tHours(entry.hours),
        date: formatDate(entry.weekStart),
      }),
      confirmText: t("Delete"),
      variant: "destructive",
      onConfirm: async () => {
        try {
          await deleteWorklog.mutateAsync(entry.id);
          toast({
            title: t("Entry Deleted"),
            description: t("Hour entry has been removed.")
          });
        } catch (error) {
          toast({
            title: t("Error"),
            description: getApiErrorMessage(error, t("Failed to delete hours. Please try again.")),
            variant: "destructive"
          });
        }
      }
    });
  };

  // Custom filter function for status
  const filteredEntries = worklog.filter(entry => {
    const search = searchAndFilter.searchTerm.toLowerCase();
    const matchesSearch = [entry.notes, entry.activity?.title, entry.activity?.description]
      .some(text => (text ?? "").toLowerCase().includes(search));

    const statusFilter = searchAndFilter.filters.status ?? "all";
    const matchesFilter = statusFilter === "all" || entry.status === statusFilter;
    
    return matchesSearch && matchesFilter;
  });

  return {
    // Data
    worklog,
    activities,
    isLoading,
    error,
    stats,
    filterOptions,
    filteredEntries,
    
    // Search and filter
    searchAndFilter,
    
    // Modal and form
    logHoursModal,
    confirmDialog,
    form,
    editingEntry,
    lastDay,
    week,
    
    // Actions
    handleSubmitHours,
    handleEditEntry,
    handleDeleteEntry,
    handleLogHours,
    closeForm,
    
    // Loading states
    isSubmitting: createWorkLogMutation.isPending || updateWorklog.isPending,
    isDeleting: deleteWorklog.isPending
  };
};
