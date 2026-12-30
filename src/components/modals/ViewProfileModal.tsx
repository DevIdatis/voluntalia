import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { User, Mail, Calendar, Activity, Award, Clock } from "lucide-react";
import { User as UserType } from "@/types/user";
import { useWorkLogsForUser } from "@/hooks/workLog/useWorkLogsForUser";
import { LoadError } from "@/components/common/LoadError";
import { ReviewHoursButtons } from "@/components/hours/ReviewHoursButtons";
import { formatDate as formatShortDate, todayISO } from "@/lib/formatDate";
import { getInitials } from "@/lib/utils";
import { t, tData, tHours, tNumber } from "@/i18n";

const formatDate = (date: string) => formatShortDate(date, { format: "long" });

interface ViewProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  volunteer: UserType | null;
}

const ViewProfileModal: React.FC<ViewProfileModalProps> = ({
  isOpen,
  onClose,
  volunteer
}) => {
  const { data: loadedWorklog, isError, refetch } = useWorkLogsForUser(volunteer?.id, isOpen);
  const worklog = loadedWorklog ?? [];
  const totalHours = worklog
    .filter((entry) => entry.status !== "rejected")
    .reduce((sum, entry) => sum + (entry.hours || 0), 0);

  if (!volunteer) return null;

  const upcomingActivities =
    volunteer.volunteerActivities?.filter((activity) => activity.date >= todayISO()).length ?? 0;

  const statusVariant = (status?: string) =>
    status === 'approved' ? 'default' : status === 'rejected' ? 'destructive' : 'secondary';

  const getRoleColor = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'admin': return 'bg-destructive text-destructive-foreground';
      case 'coordinator': return 'bg-primary text-primary-foreground';
      case 'volunteer': return 'bg-secondary text-secondary-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <User className="h-5 w-5" />
            <span>{t("Volunteer Profile")}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Profile Header */}
          <div className="flex items-center space-x-4">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xl">
                {getInitials(volunteer.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-foreground">{volunteer.name}</h2>
              <div className="flex items-center space-x-2 mt-1">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{volunteer.email}</span>
              </div>
              {volunteer.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {volunteer.skills.map((skill) => (
                    <Badge key={skill.id} variant="outline">{skill.name}</Badge>
                  ))}
                </div>
              )}
              <div className="flex items-center space-x-2 mt-2">
                <Badge className={getRoleColor(volunteer.role)}>
                  {tData(volunteer.role || 'Volunteer')}
                </Badge>
              </div>
            </div>
          </div>

          <Separator />

          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-primary" />
                <span>{t("Basic Information")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t("Member Since")}</p>
                  <p className="text-foreground">{formatDate(volunteer.createdAt)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t("Role")}</p>
                  <p className="text-foreground capitalize">{tData(volunteer.role || 'Volunteer')}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Activities */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Activity className="h-5 w-5 text-soft-green" />
                  <span>{t("Assigned Activities")}</span>
                </div>
                <Badge variant="outline">
                  {volunteer.volunteerActivities?.length === 1
                    ? t("1 activity")
                    : t("{count} activities", { count: volunteer.volunteerActivities?.length ?? 0 })}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {volunteer.volunteerActivities && volunteer.volunteerActivities.length > 0 ? (
                <div className="space-y-3">
                  {volunteer.volunteerActivities.map((activity) => (
                    <div 
                      key={activity.id} 
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium text-foreground">{activity.title}</h4>
                        {activity.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {activity.description}
                          </p>
                        )}
                      </div>
                      <Badge variant="secondary" className="ml-2">
                        {formatDate(activity.date)}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">{t("No activities assigned yet")}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Volunteer Hours */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-warm-accent" />
                <span>{t("Volunteer Hours")}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!loadedWorklog ? (
                isError ? (
                  <LoadError message={t("Could not load the hours.")} onRetry={refetch} />
                ) : (
                  <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
                )
              ) : worklog.length > 0 ? (
                <div className="space-y-3">
                  {worklog.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                    >
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium text-foreground">
                            {t("{hours} - Week of {date}", {
                              hours: tHours(entry.hours),
                              date: formatDate(entry.weekStart),
                            })}
                          </span>
                          <Badge variant={statusVariant(entry.status)}>
                            {tData(entry.status || 'pending')}
                          </Badge>
                        </div>
                        {entry.notes && (
                          <p className="text-sm text-muted-foreground mt-1">{entry.notes}</p>
                        )}
                      </div>
                      {entry.status === 'pending' && (
                        <ReviewHoursButtons
                          entryId={entry.id}
                          label={t("{hours} of {name}", { hours: tHours(entry.hours), name: volunteer.name })}
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">{t("No hours logged yet")}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <Clock className="h-8 w-8 text-warm-accent" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{loadedWorklog ? tNumber(totalHours) : '—'}</p>
                    <p className="text-sm text-muted-foreground">{t("Total Hours")}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <Award className="h-8 w-8 text-primary" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{volunteer.volunteerActivities?.length || 0}</p>
                    <p className="text-sm text-muted-foreground">{t("Events Joined")}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <Activity className="h-8 w-8 text-soft-green" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{upcomingActivities}</p>
                    <p className="text-sm text-muted-foreground">{t("Upcoming Activities")}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ViewProfileModal;