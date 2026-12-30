import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, Calendar, Users, Hourglass, User, FileText, Lock, LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { LoadError } from "@/components/common/LoadError";
import { useDashboardStats } from "@/hooks/dashboard/useDashboardStats";
import { useCurrentUser } from "@/hooks/user/useCurrentUser";
import { usePendingWorkLogs } from "@/hooks/workLog/usePendingWorkLogs";
import { useWorkLog } from "@/hooks/workLog/useWorkLog";
import { useResource } from "@/hooks/resource/useResource";
import { useAuth } from "@/contexts/AuthContext";
import { isLegal, isVolunteer } from "@/config/permissions";
import { getPersonalHours, getUpcoming } from "@/lib/personalStats";
import { t, tNumber } from "@/i18n";

interface StatCardProps {
  label: string;
  /** undefined mientras no se conoce: nunca se muestra como 0. */
  value: number | undefined;
  icon: LucideIcon;
  iconClass: string;
  boxClass: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon: Icon, iconClass, boxClass }) => (
  <Card className="p-6 bg-gradient-card shadow-card hover:shadow-hover transition-smooth">
    <div className="flex items-center space-x-4">
      <div className={`p-3 rounded-lg ${boxClass}`}>
        <Icon className={`h-6 w-6 ${iconClass}`} />
      </div>
      <div>
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold text-foreground">{tNumber(value ?? "—")}</p>
      </div>
    </div>
  </Card>
);

const BLUE = { iconClass: "text-soft-blue", boxClass: "bg-soft-blue/10" };
const GREEN = { iconClass: "text-soft-green", boxClass: "bg-soft-green/10" };
const AMBER = { iconClass: "text-amber-600", boxClass: "bg-warm-accent/20" };

interface Query {
  data: unknown;
  isError: boolean;
  refetch: () => void;
}

const StatsError: React.FC<{ queries: Query[] }> = ({ queries }) => {
  const failed = queries.filter((query) => query.isError && query.data === undefined);
  if (failed.length === 0) return null;
  return (
    <div className="mt-6 flex justify-center">
      <LoadError
        message={t("Some figures could not be loaded.")}
        onRetry={() => failed.forEach((query) => query.refetch())}
      />
    </div>
  );
};

const CoordinatorStats = () => {
  const stats = useDashboardStats();
  const pending = usePendingWorkLogs();

  return (
    <>
      <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label={t("Active Volunteers")} value={stats.data?.totalVolunteers} icon={Users} {...BLUE} />
        <StatCard label={t("Active Events")} value={stats.data?.activeActivities} icon={Calendar} {...GREEN} />
        <StatCard label={t("Hours This Month")} value={stats.data?.hoursThisMonth} icon={Plus} {...AMBER} />
        <StatCard label={t("Entries to Review")} value={pending.data?.length} icon={Hourglass} {...BLUE} />
      </div>
      <StatsError queries={[stats, pending]} />
    </>
  );
};

const VolunteerStats = () => {
  const profile = useCurrentUser();
  const worklog = useWorkLog();
  const hours = worklog.data && getPersonalHours(worklog.data);
  const upcoming = profile.data && getUpcoming(profile.data.user.volunteerActivities ?? []).length;

  return (
    <>
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label={t("My Upcoming Activities")} value={upcoming} icon={Calendar} {...GREEN} />
        <StatCard label={t("My Hours This Month")} value={hours?.thisMonth} icon={Plus} {...AMBER} />
        <StatCard label={t("My Hours Pending Approval")} value={hours?.pending} icon={Hourglass} {...BLUE} />
      </div>
      <StatsError queries={[profile, worklog]} />
    </>
  );
};

const LegalStats = () => {
  const resources = useResource();
  const restricted = resources.data?.filter((resource) => resource.restricted).length;

  return (
    <>
      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatCard label={t("Restricted Documents")} value={restricted} icon={Lock} {...AMBER} />
        <StatCard
          label={t("Documents for Everyone")}
          value={resources.data && resources.data.length - restricted}
          icon={FileText}
          {...BLUE}
        />
      </div>
      <StatsError queries={[resources]} />
    </>
  );
};

export const DashboardHero = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const volunteer = isVolunteer(user?.role);
  const legal = isLegal(user?.role);

  return (
    <div className="bg-gradient-soft py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            {t("Welcome to VoluntALIA Volunteer Portal")}
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            {t("Empowering communities through organized volunteer efforts. Track your impact, connect with others, and make a difference.")}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              size="lg"
              className="bg-gradient-primary hover:shadow-hover transition-smooth"
              onClick={() => navigate(volunteer || legal ? "/profile" : "/activities")}
            >
              {volunteer || legal ? <User className="h-5 w-5 mr-2" /> : <Plus className="h-5 w-5 mr-2" />}
              {volunteer || legal ? t("My Profile") : t("View Activities")}
            </Button>
            <Button variant="outline" size="lg" className="shadow-soft" onClick={() => navigate(legal ? "/resources" : "/hours")}>
              {legal ? <FileText className="h-5 w-5 mr-2" /> : <Calendar className="h-5 w-5 mr-2" />}
              {legal ? t("Documents") : t("My Hours")}
            </Button>
          </div>
        </div>

        {volunteer ? <VolunteerStats /> : legal ? <LegalStats /> : <CoordinatorStats />}
      </div>
    </div>
  );
};
