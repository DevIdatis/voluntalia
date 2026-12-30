import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FolderKanban, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadError } from "@/components/common/LoadError";
import { PageControls } from "@/components/common/PageControls";
import { PageLayout } from "@/components/common/PageLayout";
import { SearchFilterBar } from "@/components/common/SearchFilterBar";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { isCoordinator } from "@/config/permissions";
import { useAuth } from "@/contexts/AuthContext";
import { useListState } from "@/hooks/common/useListState";
import { useProjects } from "@/hooks/project/useProjects";
import { PROJECT_STATUSES, ProjectStatus } from "@/types/project";
import { t, tCapitalized } from "@/i18n";

const PROJECTS_PER_PAGE = 9;
const ALL = "all";

const Projects = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canCreate = isCoordinator(user?.role);
  const { searchTerm, setSearchTerm, search, page, setPage } = useListState();
  const [status, setStatus] = useState<ProjectStatus | typeof ALL>(ALL);
  const [isCreating, setIsCreating] = useState(false);
  const { data, isError, refetch } = useProjects({
    search,
    status: status === ALL ? undefined : status,
    page,
    pageSize: PROJECTS_PER_PAGE,
  });
  const isFiltered = !!search || status !== ALL;

  return (
    <PageLayout
      title={t("Projects")}
      description={canCreate ? t("Group activities and people around a goal") : t("The projects you take part in")}
    >
      <SearchFilterBar
        className="mb-6"
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder={t("Search projects...")}
        filterValue={status}
        onFilterChange={(value) => {
          setStatus(value as ProjectStatus | typeof ALL);
          setPage(1);
        }}
        filterOptions={[
          { value: ALL, label: t("All Status") },
          ...PROJECT_STATUSES.map((value) => ({ value, label: tCapitalized(value) })),
        ]}
        actions={
          canCreate && (
            <Button onClick={() => setIsCreating(true)} className="shadow-soft">
              <Plus className="mr-2 h-4 w-4" />
              {t("Create Project")}
            </Button>
          )
        }
      />

      {!data ? (
        isError ? (
          <LoadError message={t("Could not load the projects.")} onRetry={refetch} />
        ) : (
          <p className="text-muted-foreground">{t("Loading...")}</p>
        )
      ) : data.items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FolderKanban className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">
              {isFiltered
                ? t("No projects match your search.")
                : canCreate
                  ? t("There are no projects yet.")
                  : t("You are not taking part in any project yet.")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
      <PageControls pagination={data?.pagination} onPageChange={setPage} />

      {isCreating && (
        <ProjectForm onClose={() => setIsCreating(false)} onSaved={({ id }) => navigate(`/projects/${id}`)} />
      )}
    </PageLayout>
  );
};

export default Projects;
