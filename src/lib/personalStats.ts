import { ActivityTask } from "@/types/activity";
import { WorkLog } from "@/types/workLog";
import { todayISO } from "./formatDate";

/** Actividades de hoy en adelante, de la más próxima a la más lejana. */
export const getUpcoming = (activities: ActivityTask[], today = todayISO()): ActivityTask[] =>
  activities
    .filter((activity) => activity.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

const sumHours = (entries: WorkLog[]) =>
  Math.round(entries.reduce((sum, entry) => sum + (entry.hours || 0), 0) * 10) / 10;

/** Horas propias para el panel. Las del mes siguen la regla de la API: todas menos las rechazadas. */
export const getPersonalHours = (worklog: WorkLog[], today = todayISO()) => ({
  thisMonth: sumHours(
    worklog.filter((e) => e.status !== "rejected" && e.weekStart.startsWith(today.slice(0, 7)))
  ),
  pending: sumHours(worklog.filter((e) => e.status === "pending")),
});
