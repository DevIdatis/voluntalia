import { WorkLog } from "@/types/workLog";
import { parseDate, todayISO } from "./formatDate";

/** Igual que en la API. */
export const MAX_WEEKLY_HOURS = 40;

const shiftDays = (date: string, days: number): string => {
  const shifted = parseDate(date);
  shifted.setDate(shifted.getDate() + days);
  return todayISO(shifted);
};

/** Lunes de la semana de una fecha AAAA-MM-DD. */
export const weekStartOf = (date: string): string =>
  shiftDays(date, -((parseDate(date).getDay() + 6) % 7));

/** Domingo de la semana de una fecha AAAA-MM-DD. */
export const weekEndOf = (date: string): string => shiftDays(weekStartOf(date), 6);

/**
 * Horas que admite una entrada en la semana de `date`, en la que ya hay `used` según la API.
 * Una entrada que ya contaba puede conservar sus horas aunque la semana supere el tope.
 */
export const getHoursLeft = (used: number, date: string, editing?: WorkLog | null): number => {
  const counted =
    editing && editing.status !== "rejected" && weekStartOf(editing.weekStart) === weekStartOf(date)
      ? editing.hours
      : 0;
  const left = Math.round((MAX_WEEKLY_HOURS - used + counted) * 100) / 100;
  return Math.max(0, left, counted);
};
