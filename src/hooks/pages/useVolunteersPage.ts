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
import { User } from '@/types/user';
import { Users, Award, Clock } from 'lucide-react';
import { useTranslation } from "react-i18next";

export const useVolunteersPage = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [searchActivity, setSearchActivity] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [skillFilter, setSkillFilter] = useState('all');
  const [hoursRange, setHoursRange] = useState('all');
  const [eventsRange, setEventsRange] = useState('all');
  const [joinDateFilter, setJoinDateFilter] = useState('all');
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
    currentPage,
    filteredData: filteredVolunteers,
    paginatedData: paginatedVolunteers,
    totalItems,
    totalPages,
    setSearchTerm,
    setMainFilter,
    setCurrentPage,
    resetSearch,
  } = useSearchAndFilter({
    data: users,
    searchFields: ['name', 'email'],
    defaultFilter: 'all',
    itemsPerPage: 6,
  });

  // Further filter volunteers based on advanced filters
  const finalFilteredVolunteers = useMemo(() => {
    return filteredVolunteers.filter((volunteer) => {
      const matchesStatus =
        filters.main === 'all' ||
        (filters.main === 'active' && volunteer.isActive === true) ||
        (filters.main === 'inactive' && volunteer.isActive === false);

      const matchesSkill =
        skillFilter === 'all' ||
        (volunteer.role &&
          volunteer.role.toLowerCase() === skillFilter.toLowerCase());

      // Add more filter logic as needed for hoursRange, eventsRange, joinDateFilter
      const matchesHours =
        hoursRange === 'all' ||
        (hoursRange === '0-50' && (volunteer.totalWorkHours || 0) <= 50) ||
        (hoursRange === '51-100' &&
          (volunteer.totalWorkHours || 0) > 50 &&
          (volunteer.totalWorkHours || 0) <= 100) ||
        (hoursRange === '101-200' &&
          (volunteer.totalWorkHours || 0) > 100 &&
          (volunteer.totalWorkHours || 0) <= 200) ||
        (hoursRange === '200+' && (volunteer.totalWorkHours || 0) > 200);

      // return matchesStatus && matchesSkill && matchesHours && matchesEvents && matchesJoinDate;
      return matchesStatus && matchesSkill && matchesHours;
    });
  }, [
    filteredVolunteers,
    filters.main,
    skillFilter,
    hoursRange,
    eventsRange,
    joinDateFilter,
  ]);

  // Recalculate pagination for final filtered data
  const finalTotalItems = finalFilteredVolunteers.length;
  const finalTotalPages = Math.ceil(finalTotalItems / 6);
  const startIndex = (currentPage - 1) * 6;
  const finalPaginatedVolunteers = finalFilteredVolunteers.slice(
    startIndex,
    startIndex + 6
  );

  // Modal management
  const addVolunteerModal = useModal();
  const viewProfileModal = useModal<User>();
  const activityModal = useModal<User>();

  // Stats configuration
  const statsConfig = [
    {
      key: 'total',
      label: t("volunteers.statsGrid.total"),
      icon: Users,
      calculate: (data: User[]) => data.length,
      color: 'text-primary',
    },
    {
      key: 'active',
      label: t("volunteers.statsGrid.active"),
      icon: Award,
      calculate: (data: User[]) =>
        data.filter((u) => u.isActive === true).length,
      color: 'text-soft-green',
    },
    {
      key: 'hours',
      label: t("volunteers.statsGrid.hours"),
      icon: Clock,
      calculate: () => dashboardStats?.hoursThisMonth ?? 0,
      color: 'text-warm-accent',
    },
    {
      key: 'new',
      label: t("volunteers.statsGrid.new"),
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

  const { stats } = useStats(users, statsConfig);

  // Handlers
  const handleDeleteVolunteer = (volunteerId: string) => {
    const volunteer = users.find((u) => u.id === volunteerId);
    if (volunteer) {
      setVolunteerToToggle(volunteer);
    }
  };

  const confirmToggleVolunteerStatus = async () => {
    if (!volunteerToToggle) return;

    const action = volunteerToToggle.isActive ? t("volunteers.toast.edit.status.deactivate") : t("volunteers.toast.edit.status.active");
    const actionCapitalized = volunteerToToggle.isActive
      ? t("volunteers.toast.edit.status.deactivate").charAt(0).toUpperCase() + t("volunteers.toast.edit.status.deactivate").slice(1)
      : t("volunteers.toast.edit.status.active").charAt(0).toUpperCase() + t("volunteers.toast.edit.status.active").slice(1);

    try {
      await toggleUserStatusMutation.mutateAsync(volunteerToToggle.id);
      toast({
        title: `${t("common.volunteer")} ${actionCapitalized}`,
        description: `${volunteerToToggle.name} ${t("volunteers.toast.edit.status.message")} ${action}.`,
      });
      setVolunteerToToggle(null);
    } catch (error) {
      const status = volunteerToToggle.isActive ? t("volunteers.toast.edit.status.error.inactive") : t("volunteers.toast.edit.status.error.active");
      toast({
        title: 'Error',
        description: t("volunteers.toast.edit.status.error.message", { status }),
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
      window.location.href = `tel:`;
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
          title: 'Activity already assigned',
          description: 'This activity is already assigned to the volunteer.',
          variant: 'destructive',
        });
        return;
      }

      await assignActivityMutation.mutateAsync({
        activityId: activityId,
        userId: userId,
      });

      toast({
        title: t("volunteers.toast.activity.success.title"),
        // description: `${activity.title} has been assigned to ${user.name}.`,
        description: t("volunteers.toast.activity.success.description", {activity: activity.title, volunteer: user.name}),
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
        title: t("volunteers.toast.activity.error.title"),
        description:
          t("volunteers.toast.activity.error.description"),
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
        title: t("volunteers.toast.activity.remove.success.title"),
        description: t("volunteers.toast.activity.remove.success.description"),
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
        title: t("volunteers.toast.activity.remove.error.title"),
        description:
          t("volunteers.toast.activity.remove.error.description"),
        variant: 'destructive',
      });
    }
  };

  const clearAllFilters = () => {
    setMainFilter('all');
    setSkillFilter('all');
    setHoursRange('all');
    setEventsRange('all');
    setJoinDateFilter('all');
    resetSearch();
  };

  const hasActiveFilters = () => {
    return (
      filters.main !== 'all' ||
      skillFilter !== 'all' ||
      hoursRange !== 'all' ||
      eventsRange !== 'all' ||
      joinDateFilter !== 'all' ||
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
    skillFilter,
    setSkillFilter,
    hoursRange,
    setHoursRange,
    eventsRange,
    setEventsRange,
    joinDateFilter,
    setJoinDateFilter,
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
