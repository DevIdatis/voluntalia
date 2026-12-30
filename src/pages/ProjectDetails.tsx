import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Activity, ArrowLeft, Clock, Edit, Hourglass, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { LoadError } from "@/components/common/LoadError";
import { PageLayout } from "@/components/common/PageLayout";
import { StatsGrid } from "@/components/common/StatsGrid";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { ProjectItemsCard } from "@/components/projects/ProjectItemsCard";
import { ProjectStatusBadge } from "@/components/projects/ProjectStatusBadge";
import { isCoordinator } from "@/config/permissions";
import { useAuth } from "@/contexts/AuthContext";
import { useDeleteProject } from "@/hooks/project/useProjectMutations";
import { useProject } from "@/hooks/project/useProjects";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage, isNotFound } from "@/lib/apiError";
import { formatPeriod } from "@/lib/formatDate";
import { t } from "@/i18n";

const BackLink = () => (
  <Button asChild variant="ghost" size="sm">
    <Link to="/projects">
      <ArrowLeft className="mr-2 h-4 w-4" />
      {t("All projects")}
    </Link>
  </Button>
);

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: project, error, refetch } = useProject(id);
  const deleteProject = useDeleteProject();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    try {
      await deleteProject.mutateAsync(id);
      toast({ title: t("Success"), description: t("Project deleted") });
      navigate("/projects");
    } catch (error) {
      setIsDeleting(false);
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to delete the project")),
        variant: "destructive",
      });
    }
  };

  // Tras quitarse a sí mismo del proyecto, los datos anteriores siguen en memoria: manda el error
  if (!project || isNotFound(error)) {
    return (
      <PageLayout title={t("Project")}>
        <div className="space-y-4">
          {!error ? (
            <p className="text-muted-foreground">{t("Loading...")}</p>
          ) : isNotFound(error) ? (
            <p role="alert">{t("This project does not exist or you do not take part in it.")}</p>
          ) : (
            <LoadError message={t("Could not load the project.")} onRetry={refetch} />
          )}
          <BackLink />
        </div>
      </PageLayout>
    );
  }

  const stats = [
    { key: "approved", label: t("Approved hours"), value: project.approvedHours, icon: Clock, color: "text-primary" },
    { key: "pending", label: t("Hours to review"), value: project.pendingHours, icon: Hourglass, color: "text-primary" },
    { key: "volunteers", label: t("Participants"), value: project.totalVolunteers, icon: Users, color: "text-primary" },
    { key: "activities", label: t("Activities"), value: project.totalActivities, icon: Activity, color: "text-primary" },
  ];

  return (
    <PageLayout title={project.name}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <BackLink />
        <div className="flex flex-wrap gap-2">
          {project.canManage && (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              <Edit className="mr-2 h-4 w-4" />
              {t("Edit Project")}
            </Button>
          )}
          {isCoordinator(user?.role) && (
            <Button variant="destructive" size="sm" onClick={() => setIsDeleting(true)}>
              <Trash2 className="mr-2 h-4 w-4" />
              {t("Delete Project")}
            </Button>
          )}
        </div>
      </div>

      <Card className="mb-6 shadow-card">
        <CardContent className="space-y-3 p-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <ProjectStatusBadge status={project.status} />
            <span>{formatPeriod(project.startDate, project.endDate) ?? t("No dates")}</span>
            <span>
              {project.manager ? t("In charge: {name}", { name: project.manager.name }) : t("Nobody in charge")}
            </span>
          </div>
          <p className="whitespace-pre-line break-words">{project.description || t("No description")}</p>
        </CardContent>
      </Card>

      <StatsGrid stats={stats} columns={4} className="mb-6" />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <ProjectItemsCard project={project} kind="activities" />
        <ProjectItemsCard project={project} kind="volunteers" />
      </div>

      {isEditing && <ProjectForm project={project} onClose={() => setIsEditing(false)} />}
      <ConfirmDialog
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        onConfirm={handleDelete}
        isLoading={deleteProject.isPending}
        title={t("Delete Project")}
        description={t("\"{name}\" will be deleted. Its activities and hours are kept, without a project.", { name: project.name })}
        confirmText={t("Delete")}
        variant="destructive"
      />
    </PageLayout>
  );
};

export default ProjectDetails;
