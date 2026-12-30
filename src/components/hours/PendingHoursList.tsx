import { Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { LoadError } from "@/components/common/LoadError";
import { ReviewHoursButtons } from "@/components/hours/ReviewHoursButtons";
import { usePendingWorkLogs } from "@/hooks/workLog/usePendingWorkLogs";
import { formatDate } from "@/lib/formatDate";
import { t, tHours } from "@/i18n";

interface PendingHoursListProps {
  /** Muestra solo las primeras entradas. */
  limit?: number;
}

/** Solo COORDINATOR: horas de todos los usuarios por aprobar, las más antiguas primero. */
export const PendingHoursList: React.FC<PendingHoursListProps> = ({ limit }) => {
  const { data: entries, isError, refetch } = usePendingWorkLogs();

  if (!entries) {
    return isError ? (
      <LoadError message={t("Could not load the hours to review.")} onRetry={refetch} />
    ) : (
      <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-8">
        <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground">{t("No hours waiting for review")}</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {entries.slice(0, limit).map((entry) => {
        const hours = tHours(entry.hours);
        return (
          <li key={entry.id}>
            <Card className="shadow-card">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex-1 min-w-0 break-words">
                  <p className="font-medium text-foreground">
                    {entry.user.name} - {hours}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("Week of {date}", { date: formatDate(entry.weekStart, { format: "medium" }) })}
                    {entry.activity && ` • ${entry.activity.title}`}
                  </p>
                  {entry.notes && (
                    <p className="text-sm text-muted-foreground mt-1">{entry.notes}</p>
                  )}
                </div>
                <ReviewHoursButtons entryId={entry.id} label={t("{hours} of {name}", { hours, name: entry.user.name })} />
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ul>
  );
};
