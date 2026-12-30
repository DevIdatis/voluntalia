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
 * Horas que admite una entrada en la semana de `date`. Las rechazadas no cuentan.
 * Una entrada que ya contaba puede conservar sus horas aunque la semana supere el tope.
 */
export const getHoursLeft = (worklog: WorkLog[], date: string, editing?: WorkLog | null): number => {
  const week = weekStartOf(date);
  const used = worklog
    .filter((e) => e.id !== editing?.id && e.status !== "rejected" && weekStartOf(e.weekStart) === week)
    .reduce((sum, e) => sum + (e.hours || 0), 0);
  const left = Math.max(0, Math.round((MAX_WEEKLY_HOURS - used) * 100) / 100);
  const keeps = editing && editing.status !== "rejected" && weekStartOf(editing.weekStart) === week;
  return keeps ? Math.max(left, editing.hours) : left;
};
