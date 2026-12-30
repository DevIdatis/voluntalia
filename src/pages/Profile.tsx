import { Navigation } from '@/components/Navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Calendar,
  Clock,
  Award,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/user/useCurrentUser';
import { useWorkLog } from '@/hooks/workLog/useWorkLog';
import { formatPhoneNumber, getInitials } from '@/lib/utils';
import { formatDate } from '@/lib/formatDate';
import { LoadError } from '@/components/common/LoadError';
import { ChangePasswordCard } from '@/components/ChangePasswordCard';
import { PersonalInfoCard } from '@/components/profile/PersonalInfoCard';
import { SkillsCard } from '@/components/profile/SkillsCard';
import { t, tNumber } from '@/i18n';

const Profile = () => {
  const { data, isLoading, error } = useCurrentUser();
  const {
    data: loadedWorklog,
    isLoading: isWorklogLoading,
    refetch: refetchWorklog,
  } = useWorkLog();
  const worklog = loadedWorklog ?? [];
  if (isLoading || error) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <p className="text-center py-8 text-muted-foreground">
          {error ? t("Error loading your profile") : t("Loading profile...")}
        </p>
      </div>
    );
  }

  // Destructure user from data to avoid user.user syntax
  const user = data.user;

  const totalHours = worklog
    .filter((entry) => entry.status !== 'rejected')
    .reduce((sum, entry) => sum + (entry.hours || 0), 0);
  const eventsAttended = user.volunteerActivities?.length ?? 0;
  const recentActivities = worklog.slice(0, 3).map((entry) => ({
    id: entry.id,
    event: entry.activity?.title || entry.notes,
    date: entry.weekStart,
    hours: entry.hours || 0,
  }));

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">{t("My Profile")}</h1>
          <p className="text-muted-foreground mt-2">
            {t("Manage your volunteer information and track your impact")}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Overview */}
          <div className="lg:col-span-1">
            <Card className="shadow-card">
              <CardHeader className="text-center">
                <Avatar className="w-24 h-24 mx-auto mb-4">
                  <AvatarFallback className="text-2xl bg-gradient-primary text-primary-foreground">
                    {getInitials(user.name)}
                  </AvatarFallback>
                </Avatar>
                <CardTitle className="text-xl">{user.name}</CardTitle>
                <CardDescription>
                  {t("Volunteer since {name}", { name: String(new Date(user.createdAt || Date.now()).getFullYear()) })}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center grid grid-cols-2 gap-4">
                  <div className="p-3 bg-gradient-soft rounded-lg">
                    <div className="text-2xl font-bold text-primary">
                      {loadedWorklog ? tNumber(totalHours) : '—'}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t("Total Hours")}
                    </div>
                  </div>
                  <div className="p-3 bg-gradient-soft rounded-lg">
                    <div className="text-2xl font-bold text-primary">
                      {eventsAttended}
                    </div>
                    <div className="text-sm text-muted-foreground">{t("Events")}</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{user.email}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span>{formatPhoneNumber(user.phone || '')}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span>{`${user.city || ''}, ${user.country || ''}`}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Profile Details */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="personal" className="space-y-6">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="personal">{t("Personal Info")}</TabsTrigger>
                <TabsTrigger value="activity">{t("Activity")}</TabsTrigger>
                <TabsTrigger value="skills">{t("Skills")}</TabsTrigger>
              </TabsList>

              <TabsContent value="personal" className="space-y-6">
                <PersonalInfoCard user={user} />
                <ChangePasswordCard />
              </TabsContent>

              <TabsContent value="activity">
                <Card className="shadow-card">
                  <CardHeader>
                    <CardTitle>{t("Recent Activity")}</CardTitle>
                    <CardDescription>
                      {t("Your latest volunteer contributions")}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {isWorklogLoading ? (
                        <p className="text-sm text-muted-foreground">{t("Loading activity...")}</p>
                      ) : !loadedWorklog ? (
                        <LoadError message={t("Could not load your hours.")} onRetry={refetchWorklog} />
                      ) : recentActivities.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{t("No hours logged yet.")}</p>
                      ) : (
                        recentActivities.map((activity) => (
                          <div
                            key={activity.id}
                            className="flex items-center justify-between p-4 bg-gradient-soft rounded-lg"
                          >
                            <div className="flex items-center space-x-3">
                              <Award className="h-5 w-5 text-primary" />
                              <div>
                                <p className="font-medium">{activity.event}</p>
                                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                                  <span className="flex items-center space-x-1">
                                    <Calendar className="h-3 w-3" />
                                    <span>{formatDate(activity.date, { format: 'medium' })}</span>
                                  </span>
                                  <span className="flex items-center space-x-1">
                                    <Clock className="h-3 w-3" />
                                    <span>{tNumber(activity.hours)}h</span>
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="skills">
                <SkillsCard skills={user.skills ?? []} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Profile;
