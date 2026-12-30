import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, ArrowRight, CheckCircle, Lock } from "lucide-react";
import { LoadError } from "@/components/common/LoadError";
import { PendingHoursList } from "@/components/hours/PendingHoursList";
import { useActivities } from "@/hooks/activity/useActivities";
import { useCurrentUser } from "@/hooks/user/useCurrentUser";
import { useWorkLog } from "@/hooks/workLog/useWorkLog";
import { useResource } from "@/hooks/resource/useResource";
import { useAuth } from "@/contexts/AuthContext";
import { isLegal, isVolunteer } from "@/config/permissions";
import { formatDate } from "@/lib/formatDate";
import { getUpcoming } from "@/lib/personalStats";
import { ActivityTask } from "@/types/activity";
import { t, tData, tNumber } from "@/i18n";

const PREVIEW_ITEMS = 3;

const UpcomingActivities: React.FC<{
  description: string;
  emptyText: string;
  activities: ActivityTask[] | undefined;
  isError: boolean;
  onRetry: () => void;
}> = ({ description, emptyText, activities, isError, onRetry }) => (
  <Card className="shadow-card hover:shadow-hover transition-smooth">
    <CardHeader>
      <CardTitle className="flex items-center space-x-2">
        <Clock className="h-5 w-5 text-soft-blue" />
        <span>{t("Upcoming Activities")}</span>
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      {!activities ? (
        isError ? (
          <LoadError message={t("Could not load the activities.")} onRetry={onRetry} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
        )
      ) : activities.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        activities.map((activity) => (
          <div key={activity.id} className="p-4 bg-gradient-soft rounded-lg border border-border">
            <h4 className="font-medium text-foreground mb-2">{activity.title}</h4>
            <div className="space-y-1 text-sm text-muted-foreground">
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>{formatDate(activity.date, { format: "medium" })}</span>
              </div>
              {activity.description && <p>{activity.description}</p>}
              {activity.totalVolunteers !== undefined && (
                <div className="flex items-center space-x-2">
                  <Users className="h-4 w-4" />
                  <span>
                    {activity.totalVolunteers === 1
                      ? t("1 volunteer signed up")
                      : t("{count} volunteers signed up", { count: activity.totalVolunteers })}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))
      )}
    </CardContent>
  </Card>
);

const QuickLink: React.FC<{ to: string; children: React.ReactNode }> = ({ to, children }) => {
  const navigate = useNavigate();
  return (
    <Button variant="outline" size="sm" className="shadow-soft" onClick={() => navigate(to)}>
      {children}
      <ArrowRight className="h-4 w-4 ml-1" />
    </Button>
  );
};

const QuickActions: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="pt-4 border-t border-border">
    <h5 className="font-medium text-foreground mb-3">{t("Quick Actions")}</h5>
    <div className="grid grid-cols-2 gap-3">{children}</div>
  </div>
);

/** Toda la organización: próximas actividades y horas por revisar. */
const CoordinatorContent = () => {
  const { data, isError, refetch } = useActivities();

  return (
    <>
      <UpcomingActivities
        description={t("The next activities of the organization")}
        emptyText={t("No upcoming activities scheduled.")}
        activities={data && getUpcoming(data).slice(0, PREVIEW_ITEMS)}
        isError={isError}
        onRetry={refetch}
      />
      <Card className="shadow-card hover:shadow-hover transition-smooth">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-soft-green" />
            <span>{t("Hours to Review")}</span>
          </CardTitle>
          <CardDescription>{t("The oldest entries waiting for approval")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <PendingHoursList limit={PREVIEW_ITEMS} />
          <QuickActions>
            <QuickLink to="/hours?view=pending">{t("Review All")}</QuickLink>
            <QuickLink to="/activities">{t("View Activities")}</QuickLink>
          </QuickActions>
        </CardContent>
      </Card>
    </>
  );
};

/** Solo lo propio: las actividades asignadas y las últimas horas. */
const VolunteerContent = () => {
  const profile = useCurrentUser();
  const { data: worklog, isError, refetch } = useWorkLog();

  const recentWorklog = [...(worklog ?? [])]
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart))
    .slice(0, PREVIEW_ITEMS);

  return (
    <>
      <UpcomingActivities
        description={t("Activities you are assigned to")}
        emptyText={t("You have no upcoming activities assigned.")}
        activities={profile.data && getUpcoming(profile.data.user.volunteerActivities ?? [])}
        isError={profile.isError}
        onRetry={profile.refetch}
      />
      <Card className="shadow-card hover:shadow-hover transition-smooth">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-soft-green" />
            <span>{t("Recent Activity")}</span>
          </CardTitle>
          <CardDescription>{t("Your latest logged volunteer hours")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!worklog ? (
            isError ? (
              <LoadError message={t("Could not load your hours.")} onRetry={refetch} />
            ) : (
              <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
            )
          ) : recentWorklog.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No hours logged yet.")}</p>
          ) : (
            recentWorklog.map((entry) => (
              <div key={entry.id} className="p-4 bg-gradient-soft rounded-lg border border-border">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <Badge
                        variant={
                          entry.status === "approved"
                            ? "default"
                            : entry.status === "rejected"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {tData(entry.status || "pending")}
                      </Badge>
                      <span className="font-medium text-foreground">
                        {entry.activity?.title || entry.notes}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{t("Week of {date}", { date: formatDate(entry.weekStart) })}</p>
                  </div>
                  <p className="text-lg font-bold text-foreground">{tNumber(entry.hours ?? 0)}h</p>
                </div>
              </div>
            ))
          )}
          <QuickActions>
            <QuickLink to="/hours">{t("My Hours")}</QuickLink>
            <QuickLink to="/profile">{t("My Profile")}</QuickLink>
          </QuickActions>
        </CardContent>
      </Card>
    </>
  );
};

/** Los últimos documentos reservados, que la API ya da del más reciente al más antiguo. */
const LegalContent = () => {
  const { data, isError, refetch } = useResource();
  const recent = data?.filter((resource) => resource.restricted).slice(0, PREVIEW_ITEMS);

  return (
    <Card className="shadow-card hover:shadow-hover transition-smooth lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Lock className="h-5 w-5 text-amber-600" />
          <span>{t("Latest Restricted Documents")}</span>
        </CardTitle>
        <CardDescription>{t("Only coordinators and legal can see them")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!recent ? (
          isError ? (
            <LoadError message={t("Could not load the documents.")} onRetry={refetch} />
          ) : (
            <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
          )
        ) : recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No restricted documents yet.")}</p>
        ) : (
          recent.map((resource) => (
            <div key={resource.id} className="p-4 bg-gradient-soft rounded-lg border border-border">
              <p className="font-medium text-foreground break-words">{resource.filename}</p>
              <p className="text-sm text-muted-foreground">
                {formatDate(resource.createdAt, { format: "medium" })}
              </p>
            </div>
          ))
        )}
        <QuickActions>
          <QuickLink to="/resources">{t("View Documents")}</QuickLink>
          <QuickLink to="/notifications">{t("Notifications")}</QuickLink>
        </QuickActions>
      </CardContent>
    </Card>
  );
};

export const DashboardContent = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {isVolunteer(user?.role) ? (
          <VolunteerContent />
        ) : isLegal(user?.role) ? (
          <LegalContent />
        ) : (
          <CoordinatorContent />
        )}
      </div>
    </div>
  );
};
