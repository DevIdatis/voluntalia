import { useState } from "react";
import { useWorkLog, useWorkLogSummary, useWorkLogWeek } from "@/hooks/workLog/useWorkLog";
import { useCreateWorkLog } from "@/hooks/workLog/useCreateWorkLog";
import { useDeleteWorklog } from "@/hooks/workLog/useDeleteWorkLog";
import { useUpdateWorklog } from "@/hooks/workLog/useUpdateWorkLog";
import { useCurrentUser } from "@/hooks/user/useCurrentUser";
import { useListState } from "@/hooks/common/useListState";
import { useModal } from "@/hooks/common/useModal";
import { useFormData } from "@/hooks/common/useFormData";
import { useConfirmDialog } from "@/hooks/common/useConfirmDialog";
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

const ENTRIES_PER_PAGE = 10;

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
  const { searchTerm, setSearchTerm, search, page, setPage } = useListState();
  const [status, setStatusState] = useState("all");
  const { data, isLoading, error } = useWorkLog({
    search,
    status: status === "all" ? undefined : status,
    page,
    pageSize: ENTRIES_PER_PAGE,
  });
  const { data: summary } = useWorkLogSummary();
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

  const setStatus = (value: string) => {
    setStatusState(value);
    setPage(1);
  };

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
      // Si aún no se sabe cuántas quedan, decide la API
      if (hours > hoursLeft) {
        errors.hours = t("Hours cannot exceed the {name} available that week", { name: hoursLeft });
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

  const { date } = form.formData;
  const { data: loggedWeek } = useWorkLogWeek(date);
  const hoursLeft = loggedWeek && getHoursLeft(loggedWeek.hours, date, editingEntry);
  const week = date && { start: weekStartOf(date), hoursLeft };

  const stats = [
    {
      key: 'total',
      label: t("Total Hours"),
      value: summary?.totalHours ?? '—',
      icon: Clock,
      color: 'text-primary'
    },
    {
      key: 'approved',
      label: t("Approved Hours"),
      value: summary?.approvedHours ?? '—',
      icon: Award,
      color: 'text-soft-green'
    },
    {
      key: 'pending',
      label: t("Pending Hours"),
      value: summary?.pendingHours ?? '—',
      icon: Clock,
      color: 'text-warm-accent'
    },
    {
      key: 'entries',
      label: t("Total Entries"),
      value: summary?.entries ?? '—',
      icon: Calendar,
      color: 'text-destructive'
    }
  ];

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

  return {
    // Data
    entries: data?.items ?? [],
    activities,
    isLoading,
    error,
    stats,
    filterOptions,
    
    // Search, filter and pagination
    searchTerm,
    setSearchTerm,
    status,
    setStatus,
    pagination: data?.pagination,
    setPage,
    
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
