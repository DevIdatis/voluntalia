import { useState, useMemo } from 'react';
import { useUsers } from '@/hooks/user/useUsers';
import { useActivities } from '@/hooks/activity/useActivities';
import {
  useAssignActivity,
  useUnassignActivity,
} from '@/hooks/activity/useAssignActivity';
import { useToggleUserStatus } from '@/hooks/user/useToggleUserStatus';
import { useToast } from '@/hooks/use-toast';
import { useSearchAndFilter } from '@/hooks/common/useSearchAndFilter';
import { useModal } from '@/hooks/common/useModal';
import { useStats } from '@/hooks/common/useStats';
import { useDashboardStats } from '@/hooks/dashboard/useDashboardStats';
import { getApiErrorMessage } from '@/lib/apiError';
import {
  AdvancedFilterValues,
  matchesVolunteerFilters,
  NO_ADVANCED_FILTERS,
} from '@/lib/volunteerFilters';
import { isVolunteer } from '@/config/permissions';
import { User } from '@/types/user';
import { Users, Award, Clock } from 'lucide-react';
import { t } from '@/i18n';

const VOLUNTEERS_PER_PAGE = 6;
const SEARCH_FIELDS: (keyof User)[] = ['name', 'email', 'skills'];

export const useVolunteersPage = () => {
  const { toast } = useToast();
  const [searchActivity, setSearchActivity] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFiltersState] = useState(NO_ADVANCED_FILTERS);
  const [volunteerToToggle, setVolunteerToToggle] = useState<User | null>(null);

  // Data fetching
  const { data: users = [], isLoading, error } = useUsers();
  const { data: activities = [] } = useActivities();
  const { data: dashboardStats } = useDashboardStats();

  // Mutations
  const assignActivityMutation = useAssignActivity();
  const unassignActivityMutation = useUnassignActivity();
  const toggleUserStatusMutation = useToggleUserStatus();

  // Search and filter functionality
  const {
    searchTerm,
    filters,
    currentPage: selectedPage,
    filteredData: filteredVolunteers,
    setSearchTerm,
    setMainFilter,
    setCurrentPage,
    resetSearch,
  } = useSearchAndFilter({
    data: users,
    searchFields: SEARCH_FIELDS,
    defaultFilter: 'all',
    itemsPerPage: VOLUNTEERS_PER_PAGE,
  });

  const setAdvancedFilters = (filters: AdvancedFilterValues) => {
    setAdvancedFiltersState(filters);
    setCurrentPage(1);
  };

  // Further filter volunteers based on status and advanced filters
  const finalFilteredVolunteers = useMemo(
    () =>
      filteredVolunteers.filter((volunteer) =>
        matchesVolunteerFilters(volunteer, filters.main, advancedFilters)
      ),
    [filteredVolunteers, filters.main, advancedFilters]
  );

  const joinYears = useMemo(
    () =>
      [...new Set(users.map((u) => new Date(u.createdAt).getFullYear()))].sort(
        (a, b) => b - a
      ),
    [users]
  );

  // Recalculate pagination for final filtered data
  const finalTotalItems = finalFilteredVolunteers.length;
  const finalTotalPages = Math.ceil(finalTotalItems / VOLUNTEERS_PER_PAGE);
  const currentPage = Math.min(selectedPage, Math.max(1, finalTotalPages));
  const startIndex = (currentPage - 1) * VOLUNTEERS_PER_PAGE;
  const finalPaginatedVolunteers = finalFilteredVolunteers.slice(
    startIndex,
    startIndex + VOLUNTEERS_PER_PAGE
  );

  // Modal management
  const addVolunteerModal = useModal<User>();
  const viewProfileModal = useModal<User>();
  const activityModal = useModal<User>();

  // Stats configuration
  const statsConfig = [
    {
      key: 'total',
      label: t("Total Volunteers"),
      icon: Users,
      calculate: (data: User[]) => data.length,
      color: 'text-primary',
    },
    {
      key: 'active',
      label: t("Active Volunteers"),
      icon: Award,
      calculate: (data: User[]) =>
        data.filter((u) => u.isActive === true).length,
      color: 'text-soft-green',
    },
    {
      key: 'hours',
      label: t("Hours This Month"),
      icon: Clock,
      calculate: () => dashboardStats?.hoursThisMonth ?? '—',
      color: 'text-warm-accent',
    },
    {
      key: 'new',
      label: t("New This Month"),
      icon: Users,
      calculate: (data: User[]) => {
        const now = new Date();
        return data.filter((u) => {
          if (!u.createdAt) return false;
          const created = new Date(u.createdAt);
          return created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth();
        }).length;
      },
      color: 'text-destructive',
    },
  ];

  // La lista incluye a todos los usuarios; las cifras, solo a los voluntarios
  const volunteersOnly = useMemo(
    () => users.filter((u) => isVolunteer(u.role)),
    [users]
  );
  const { stats } = useStats(volunteersOnly, statsConfig);

  // Handlers
  const handleDeleteVolunteer = (volunteerId: string) => {
    const volunteer = users.find((u) => u.id === volunteerId);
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
      const user = users.find((u) => u.id === userId);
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
      const user = users.find((u) => u.id === userId);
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
    resetSearch();
  };

  const hasActiveFilters = () => {
    return (
      filters.main !== 'all' ||
      Object.values(advancedFilters).some((value) => value !== 'all') ||
      searchTerm !== ''
    );
  };
  return {
    // Data
    users,
    activities,
    isLoading,
    error,
    stats,

    // Filtered and paginated data
    volunteers: finalPaginatedVolunteers,
    totalItems: finalTotalItems,
    totalPages: finalTotalPages,
    currentPage,
    startIndex,

    // Search and filters
    searchTerm,
    setSearchTerm,
    filters,
    setMainFilter,
    advancedFilters,
    setAdvancedFilters,
    joinYears,
    showAdvancedFilters,
    setShowAdvancedFilters,
    clearAllFilters,
    hasActiveFilters,

    // Activity search
    searchActivity,
    setSearchActivity,

    // Pagination
    setCurrentPage,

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
