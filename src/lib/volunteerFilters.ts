import { User } from "@/types/user";

export interface AdvancedFilterValues {
  role: string;
  hours: string;
  events: string;
  joined: string;
}

export const NO_ADVANCED_FILTERS: AdvancedFilterValues = {
  role: "all",
  hours: "all",
  events: "all",
  joined: "all",
};

/** `range` es "min-max" o "min-". Excluye el mínimo salvo si es 0: "50-100" es más de 50. */
export const isInRange = (amount: number, range: string): boolean => {
  if (range === "all") return true;
  const [min, max] = range.split("-").map((limit) => (limit ? Number(limit) : Infinity));
  return (min === 0 || amount > min) && amount <= max;
};

const hasJoined = (createdAt: string, period: string, now: Date): boolean => {
  if (period === "all") return true;
  const joined = new Date(createdAt);
  if (period === "recent") {
    return joined >= new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
  }
  return joined.getFullYear() === Number(period);
};

export const matchesVolunteerFilters = (
  volunteer: User,
  status: string,
  filters: AdvancedFilterValues,
  now = new Date()
): boolean =>
  (status === "all" || volunteer.isActive === (status === "active")) &&
  (filters.role === "all" || volunteer.role === filters.role) &&
  isInRange(volunteer.totalWorkHours ?? 0, filters.hours) &&
  isInRange(volunteer.volunteerActivities?.length ?? 0, filters.events) &&
  hasJoined(volunteer.createdAt, filters.joined, now);
