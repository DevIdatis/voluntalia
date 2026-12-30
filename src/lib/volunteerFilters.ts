import { UserFilters } from "@/types/user";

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

/** `range` es "min-max" o "min-". La API excluye el mínimo, así que 0 no se envía: "0-50" incluye el 0. */
const parseRange = (range: string): { over?: number; upTo?: number } => {
  if (range === "all") return {};
  const [min, max] = range.split("-").map(Number);
  return { over: min || undefined, upTo: max || undefined };
};

const parsePeriod = (period: string, now: Date): Pick<UserFilters, "joinedFrom" | "joinedBefore"> => {
  if (period === "all") return {};
  if (period === "recent") {
    return { joinedFrom: new Date(now.getFullYear(), now.getMonth() - 3, now.getDate()).toISOString() };
  }
  const year = Number(period);
  return {
    joinedFrom: new Date(year, 0, 1).toISOString(),
    joinedBefore: new Date(year + 1, 0, 1).toISOString(),
  };
};

/** Lo elegido en la pantalla de voluntarios, como lo pide la API. */
export const toUserFilters = (
  status: string,
  filters: AdvancedFilterValues,
  now = new Date()
): UserFilters => {
  const hours = parseRange(filters.hours);
  const events = parseRange(filters.events);
  return {
    status: status === "all" ? undefined : status,
    role: filters.role === "all" ? undefined : filters.role,
    hoursOver: hours.over,
    hoursUpTo: hours.upTo,
    eventsOver: events.over,
    eventsUpTo: events.upTo,
    ...parsePeriod(filters.joined, now),
  };
};
