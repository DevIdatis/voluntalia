import { useState } from "react";
import { Activity, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LoadError } from "@/components/common/LoadError";
import { PageControls } from "@/components/common/PageControls";
import { SearchPicker } from "@/components/common/SearchPicker";
import { useSearchParam } from "@/hooks/common/useListState";
import { useAddProjectItem, useRemoveProjectItem } from "@/hooks/project/useProjectMutations";
import { useAvailableProjectItems, useProjectItems } from "@/hooks/project/useProjects";
import { useToast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate } from "@/lib/formatDate";
import { Project, ProjectItem, ProjectItemKind } from "@/types/project";
import { msg, t } from "@/i18n";

const ITEMS_PER_PAGE = 10;
const OPTIONS = 20;

const KINDS = {
  volunteers: {
    icon: Users,
    title: msg("Participants"),
    empty: msg("Nobody takes part in this project yet."),
    add: msg("Add Participant"),
    help: msg("Active volunteers and coordinators who are not in the project yet."),
    search: msg("Search users by name..."),
    noOptions: msg("No people found."),
  },
  activities: {
    icon: Activity,
    title: msg("Activities"),
    empty: msg("This project has no activities yet."),
    add: msg("Add Activity"),
    help: msg("Activities that do not belong to any project."),
    search: msg("Search activity…"),
    noOptions: msg("No activities found."),
  },
} as const;

interface ItemsProps {
  project: Project;
  kind: ProjectItemKind;
}

const AddItemDialog: React.FC<ItemsProps & { onClose: () => void }> = ({ project, kind, onClose }) => {
  const texts = KINDS[kind];
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const { data } = useAvailableProjectItems(project.id, kind, {
    search: useSearchParam(search),
    pageSize: OPTIONS,
  });
  const addItem = useAddProjectItem(project.id, kind);

  // Sigue abierto para poder añadir varios seguidos
  const handleAdd = async (item: ProjectItem) => {
    if (addItem.isPending) return;
    try {
      await addItem.mutateAsync(item.id);
      toast({ title: t("Success"), description: t("{name} added to the project", { name: item.name }) });
      setSearch("");
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to update the project")),
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(texts.add)}</DialogTitle>
          <DialogDescription>{t(texts.help)}</DialogDescription>
        </DialogHeader>
        <SearchPicker
          label={t(texts.title)}
          placeholder={t(texts.search)}
          emptyText={data ? t(texts.noOptions) : t("Loading...")}
          search={search}
          onSearchChange={setSearch}
          options={data?.items ?? []}
          onSelect={handleAdd}
        />
      </DialogContent>
    </Dialog>
  );
};

/** Las personas o las actividades de un proyecto; quien lo gestiona puede añadir y quitar. */
export const ProjectItemsCard: React.FC<ItemsProps> = ({ project, kind }) => {
  const texts = KINDS[kind];
  const Icon = texts.icon;
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const { data, isError, refetch } = useProjectItems(project.id, kind, { page, pageSize: ITEMS_PER_PAGE });
  const removeItem = useRemoveProjectItem(project.id, kind);

  const handleRemove = async (item: ProjectItem) => {
    try {
      await removeItem.mutateAsync(item.id);
      toast({ title: t("Success"), description: t("{name} removed from the project", { name: item.name }) });
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to update the project")),
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="shadow-card">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-primary" />
          {t(texts.title)}
        </CardTitle>
        {project.canManage && (
          <Button size="sm" variant="outline" onClick={() => setIsAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            {t(texts.add)}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {!data ? (
          isError ? (
            <LoadError message={t("Could not load the project.")} onRetry={refetch} />
          ) : (
            <p className="text-sm text-muted-foreground">{t("Loading...")}</p>
          )
        ) : data.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t(texts.empty)}</p>
        ) : (
          <ul aria-label={t(texts.title)} className="space-y-2">
            {data.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium">{item.name}</p>
                  {item.date && (
                    <p className="text-xs text-muted-foreground">{formatDate(item.date, { format: "medium" })}</p>
                  )}
                </div>
                {project.canManage && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-destructive hover:text-destructive"
                    onClick={() => handleRemove(item)}
                    disabled={removeItem.isPending}
                    aria-label={t("Remove {name}", { name: item.name })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <PageControls pagination={data?.pagination} onPageChange={setPage} />
      </CardContent>
      {isAdding && <AddItemDialog project={project} kind={kind} onClose={() => setIsAdding(false)} />}
    </Card>
  );
};
