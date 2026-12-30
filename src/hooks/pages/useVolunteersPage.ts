import { useState } from 'react';
import { useUsers, useUserSummary } from '@/hooks/user/useUsers';
import { useActivities } from '@/hooks/activity/useActivities';
import {
  useAssignActivity,
  useUnassignActivity,
} from '@/hooks/activity/useAssignActivity';
import { useToggleUserStatus } from '@/hooks/user/useToggleUserStatus';
import { useToast } from '@/hooks/use-toast';
import { useListState, useSearchParam } from '@/hooks/common/useListState';
import { useModal } from '@/hooks/common/useModal';
import { useDashboardStats } from '@/hooks/dashboard/useDashboardStats';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  AdvancedFilterValues,
  NO_ADVANCED_FILTERS,
  toUserFilters,
} from '@/lib/volunteerFilters';
import { User } from '@/types/user';
import { Users, Award, Clock } from 'lucide-react';
import { t } from '@/i18n';

const VOLUNTEERS_PER_PAGE = 6;
const ACTIVITY_OPTIONS = 5;

export const useVolunteersPage = () => {
  const { toast } = useToast();
  const [searchActivity, setSearchActivity] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFiltersState] = useState(NO_ADVANCED_FILTERS);
  const [volunteerToToggle, setVolunteerToToggle] = useState<User | null>(null);

  const { searchTerm, setSearchTerm, search, page, setPage } = useListState();
  const [status, setStatusState] = useState('all');

  // Data fetching
  const { data, isLoading, error } = useUsers({
    search,
    ...toUserFilters(status, advancedFilters),
    page,
    pageSize: VOLUNTEERS_PER_PAGE,
  });
  const volunteers = data?.items ?? [];
  const { data: summary } = useUserSummary();
  const { data: dashboardStats } = useDashboardStats();

  // Mutations
  const assignActivityMutation = useAssignActivity();
  const unassignActivityMutation = useUnassignActivity();
  const toggleUserStatusMutation = useToggleUserStatus();

  const setStatus = (value: string) => {
    setStatusState(value);
    setPage(1);
  };

  const setAdvancedFilters = (filters: AdvancedFilterValues) => {
    setAdvancedFiltersState(filters);
    setPage(1);
  };

  // Modal management
  const addVolunteerModal = useModal<User>();
  const viewProfileModal = useModal<User>();
  const activityModal = useModal<User>();
  const { data: unassigned } = useActivities(
    {
      search: useSearchParam(searchActivity),
      unassignedTo: activityModal.data?.id,
      pageSize: ACTIVITY_OPTIONS,
    },
    activityModal.isOpen
  );
  const activities = unassigned?.items ?? [];

  // La lista incluye a todos los usuarios; las cifras, solo a los voluntarios
  const stats = [
    {
      key: 'total',
      label: t("Total Volunteers"),
      icon: Users,
      value: summary?.total ?? '—',
      color: 'text-primary',
    },
    {
      key: 'active',
      label: t("Active Volunteers"),
      icon: Award,
      value: summary?.active ?? '—',
      color: 'text-soft-green',
    },
    {
      key: 'hours',
      label: t("Hours This Month"),
      icon: Clock,
      value: dashboardStats?.hoursThisMonth ?? '—',
      color: 'text-warm-accent',
    },
    {
      key: 'new',
      label: t("New This Month"),
      icon: Users,
      value: summary?.newThisMonth ?? '—',
      color: 'text-destructive',
    },
  ];

  // Handlers
  const handleDeleteVolunteer = (volunteerId: string) => {
    const volunteer = volunteers.find((u) => u.id === volunteerId);
    if (volunteer) {
      setVolunteerToToggle(volunteer);
    }
  };

  const confirmToggleVolunteerStatus = async () => {
    if (!volunteerToToggle) return;

    const { name, isActive: deactivating } = volunteerToToggle;

    try {
      await toggleUserStatusMutation.mutateAsync(volunteerToToggle.id);
      toast({
        title: deactivating ? t("Volunteer Deactivated") : t("Volunteer Activated"),
        description: deactivating
          ? t("{name} has been successfully deactivated.", { name })
          : t("{name} has been successfully activated.", { name }),
      });
      setVolunteerToToggle(null);
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(
          error,
          deactivating
            ? t("The volunteer could not be deactivated. Please try again.")
            : t("The volunteer could not be activated. Please try again.")
        ),
        variant: 'destructive',
      });
    }
  };

  const cancelToggleVolunteerStatus = () => {
    setVolunteerToToggle(null);
  };

  const handleContactVolunteer = (
    volunteer: User,
    method: 'email' | 'phone'
  ) => {
    if (method === 'email') {
      window.location.href = `mailto:${volunteer.email}`;
    } else {
      window.location.href = `tel:${volunteer.phone.replace(/[^\d+]/g, '')}`;
    }
  };

  const handleViewProfile = (volunteer: User) => {
    viewProfileModal.openModal(volunteer);
  };

  const handleEditVolunteerProfile = (volunteer: User) => {
    addVolunteerModal.openModal(volunteer, true);
  };

  const handleManageActivities = (volunteer: User) => {
    activityModal.openModal(volunteer);
    setSearchActivity('');
  };

  const handleAssignActivity = async (userId: string, activityId: string) => {
    try {
      const user = activityModal.data;
      if (!user) return;

      const activity = activities.find((a) => a.id === activityId);
      if (!activity) return;

      // Check if activity is already assigned
      const isAlreadyAssigned = user.volunteerActivities?.some(
        (a) => a.id === activityId
      );
      if (isAlreadyAssigned) {
        toast({
          title: t("Activity already assigned"),
          description: t("This activity is already assigned to the volunteer."),
          variant: 'destructive',
        });
        return;
      }

      await assignActivityMutation.mutateAsync({
        activityId: activityId,
        userId: userId,
      });

      toast({
        title: t("Activity assigned"),
        description: t("{activity} has been assigned to {name}.", { activity: activity.title, name: user.name }),
      });

      // Update modal data to reflect the change
      const updatedUser = {
        ...user,
        volunteerActivities: [...(user.volunteerActivities || []), activity],
      };
      activityModal.openModal(updatedUser);
      setSearchActivity('');
    } catch (error) {
      toast({
        title: t("Error assigning activity"),
        description:
          t("There was an error assigning the activity. Please try again."),
        variant: 'destructive',
      });
    }
  };

  const handleRemoveActivity = async (userId: string, activityId: string) => {
    try {
      const user = activityModal.data;
      if (!user) return;

      await unassignActivityMutation.mutateAsync({
        activityId: activityId,
        userId: userId,
      });

      toast({
        title: t("Activity removed"),
        description: t("The activity has been removed from the volunteer."),
      });

      // Update modal data to reflect the change
      const updatedUser = {
        ...user,
        volunteerActivities:
          user.volunteerActivities?.filter((a) => a.id !== activityId) || [],
      };
      activityModal.openModal(updatedUser);
    } catch (error) {
      toast({
        title: t("Error removing activity"),
        description:
          t("There was an error removing the activity. Please try again."),
        variant: 'destructive',
      });
    }
  };

  const clearAllFilters = () => {
    setAdvancedFiltersState(NO_ADVANCED_FILTERS);
    setStatusState('all');
    setSearchTerm('');
  };

  const hasActiveFilters = () => {
    return (
      status !== 'all' ||
      Object.values(advancedFilters).some((value) => value !== 'all') ||
      searchTerm !== ''
    );
  };
  return {
    // Data
    volunteers,
    activities,
    isLoading,
    error,
    stats,

    // Pagination
    pagination: data?.pagination,
    setPage,

    // Search and filters
    searchTerm,
    setSearchTerm,
    status,
    setStatus,
    advancedFilters,
    setAdvancedFilters,
    joinYears: summary?.joinYears ?? [],
    showAdvancedFilters,
    setShowAdvancedFilters,
    clearAllFilters,
    hasActiveFilters,

    // Activity search
    searchActivity,
    setSearchActivity,

    // Modals
    addVolunteerModal,
    viewProfileModal,
    activityModal,

    // Toggle status confirmation
    volunteerToToggle,
    confirmToggleVolunteerStatus,
    cancelToggleVolunteerStatus,
    isTogglingStatus: toggleUserStatusMutation.isPending,

    // Handlers
    handleDeleteVolunteer,
    handleContactVolunteer,
    handleViewProfile,
    handleEditVolunteerProfile,
    handleManageActivities,
    handleAssignActivity,
    handleRemoveActivity,
  };
};
