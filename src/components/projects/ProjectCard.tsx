import { Link } from "react-router-dom";
import { Activity, Calendar, UserCheck, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProjectStatusBadge } from "@/components/projects/ProjectStatusBadge";
import { formatPeriod } from "@/lib/formatDate";
import { Project } from "@/types/project";
import { t } from "@/i18n";

export const ProjectCard: React.FC<{ project: Project }> = ({ project }) => (
  <Card className="relative flex flex-col shadow-card transition-smooth hover:shadow-soft focus-within:ring-2 focus-within:ring-ring">
    <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
      <CardTitle className="min-w-0 break-words text-lg">
        {/* El enlace ocupa toda la tarjeta */}
        <Link to={`/projects/${project.id}`} className="outline-none after:absolute after:inset-0">
          {project.name}
        </Link>
      </CardTitle>
      <ProjectStatusBadge status={project.status} />
    </CardHeader>
    <CardContent className="flex flex-1 flex-col gap-3 text-sm text-muted-foreground">
      <p className="line-clamp-2 break-words">{project.description || t("No description")}</p>
      <div className="mt-auto space-y-1">
        <p className="flex items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0" />
          {formatPeriod(project.startDate, project.endDate) ?? t("No dates")}
        </p>
        <p className="flex items-center gap-2">
          <UserCheck className="h-4 w-4 shrink-0" />
          {project.manager ? t("In charge: {name}", { name: project.manager.name }) : t("Nobody in charge")}
        </p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0" />
            {t("Participants: {count}", { count: project.totalVolunteers })}
          </span>
          <span className="flex items-center gap-2">
            <Activity className="h-4 w-4 shrink-0" />
            {t("Activities: {count}", { count: project.totalActivities })}
          </span>
        </p>
      </div>
    </CardContent>
  </Card>
);
