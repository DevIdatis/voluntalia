import { useState } from "react";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadError } from "@/components/common/LoadError";
import { PageControls } from "@/components/common/PageControls";
import { ReviewHoursButtons } from "@/components/hours/ReviewHoursButtons";
import { useWorkLogsForUser } from "@/hooks/workLog/useWorkLogsForUser";
import { formatDate } from "@/lib/formatDate";
import { User } from "@/types/user";
import { t, tData, tHours } from "@/i18n";

const ENTRIES_PER_PAGE = 5;

const statusVariant = (status?: string) =>
  status === "approved" ? "default" : status === "rejected" ? "destructive" : "secondary";

/** Solo COORDINATOR: las horas de una persona, con los botones para revisarlas. */
export const VolunteerHoursCard: React.FC<{ volunteer: User }> = ({ volunteer }) => {
  const [page, setPage] = useState(1);
  const { data, isError, refetch } = useWorkLogsForUser(volunteer.id, { page, pageSize: ENTRIES_PER_PAGE });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Clock className="h-5 w-5 text-warm-accent" />
          <span>{t("Volunteer Hours")}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!data ? (
          isError ? (
            <LoadError message={t("Could not load the hours.")} onRetry={refetch} />
          ) : (
            <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
          )
        ) : data.items.length > 0 ? (
          <div className="space-y-3">
            {data.items.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-medium text-foreground">
                      {t("{hours} - Week of {date}", {
                        hours: tHours(entry.hours),
                        date: formatDate(entry.weekStart, { format: "long" }),
                      })}
                    </span>
                    <Badge variant={statusVariant(entry.status)}>{tData(entry.status || "pending")}</Badge>
                  </div>
                  {entry.notes && <p className="text-sm text-muted-foreground mt-1">{entry.notes}</p>}
                </div>
                {entry.status === "pending" && (
                  <ReviewHoursButtons
                    entryId={entry.id}
                    label={t("{hours} of {name}", { hours: tHours(entry.hours), name: volunteer.name })}
                  />
                )}
              </div>
            ))}
            <PageControls pagination={data.pagination} onPageChange={setPage} />
          </div>
        ) : (
          <div className="text-center py-8">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">{t("No hours logged yet")}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
