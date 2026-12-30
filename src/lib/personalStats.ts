import { ActivityTask } from "@/types/activity";
import { todayISO } from "./formatDate";

/** Actividades de hoy en adelante, de la más próxima a la más lejana. */
export const getUpcoming = (activities: ActivityTask[], today = todayISO()): ActivityTask[] =>
  activities
    .filter((activity) => activity.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
