import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormModal } from "@/components/common/FormModal";
import { SearchPicker } from "@/components/common/SearchPicker";
import { ROLES, isCoordinator } from "@/config/permissions";
import { useAuth } from "@/contexts/AuthContext";
import { useFormData } from "@/hooks/common/useFormData";
import { useSearchParam } from "@/hooks/common/useListState";
import { useSaveProject } from "@/hooks/project/useProjectMutations";
import { useToast } from "@/hooks/use-toast";
import { useUserSearch } from "@/hooks/user/useUsers";
import { getApiErrorMessage } from "@/lib/apiError";
import { Project, PROJECT_STATUSES, ProjectDetails, ProjectPerson, ProjectStatus } from "@/types/project";
import { t, tCapitalized } from "@/i18n";

const MANAGER_OPTIONS = 20;

interface ProjectFormProps {
  /** Sin proyecto, crea uno. */
  project?: Project;
  onClose: () => void;
  onSaved?: (project: ProjectDetails) => void;
}

interface FormValues {
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  manager: ProjectPerson | null;
}

const validate = ({ name, startDate, endDate }: FormValues) => {
  const errors: Record<string, string> = {};
  if (!name.trim()) errors.name = t("Project name is required");
  if (startDate && endDate && endDate < startDate) {
    errors.endDate = t("The end date cannot be before the start date");
  }
  return Object.keys(errors).length > 0 ? errors : null;
};

const FieldError: React.FC<{ id: string; message?: string }> = ({ id, message }) =>
  message ? <p id={id} className="mt-1 text-sm text-destructive">{message}</p> : null;

/** Se monta al abrirlo, para que empiece siempre con los datos actuales. */
export const ProjectForm: React.FC<ProjectFormProps> = ({ project, onClose, onSaved }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const canChooseManager = isCoordinator(user?.role);
  const saveProject = useSaveProject(project?.id);
  const { formData, errors, updateField, validateForm } = useFormData<FormValues>({
    initialValues: {
      name: project?.name ?? "",
      description: project?.description ?? "",
      status: project?.status ?? "planned",
      startDate: project?.startDate ?? "",
      endDate: project?.endDate ?? "",
      manager: project?.manager ?? null,
    },
    validate,
  });

  const [managerSearch, setManagerSearch] = useState("");
  const { data: people } = useUserSearch(
    useSearchParam(canChooseManager ? managerSearch : ""),
    MANAGER_OPTIONS
  );
  const managers = managerSearch.trim()
    ? (people?.items ?? []).filter(({ role }) => role !== ROLES.LEGAL)
    : [];

  const handleSubmit = async () => {
    if (!validateForm()) return;
    try {
      const saved = await saveProject.mutateAsync({
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        status: formData.status,
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
        ...(canChooseManager && { managerId: formData.manager?.id ?? null }),
      });
      toast({ title: t("Success"), description: t("Project saved") });
      onClose();
      onSaved?.(saved);
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to save the project")),
        variant: "destructive",
      });
    }
  };

  return (
    <FormModal
      isOpen
      onClose={onClose}
      onSubmit={handleSubmit}
      title={project ? t("Edit Project") : t("Create New Project")}
      submitText={project ? t("Save") : t("Create Project")}
      isLoading={saveProject.isPending}
    >
      <div className="space-y-4">
        <div>
          <Label htmlFor="project-name">{t("Project Name *")}</Label>
          <Input
            id="project-name"
            value={formData.name}
            maxLength={255}
            onChange={(e) => updateField("name", e.target.value)}
            aria-invalid={!!errors.name}
            aria-describedby="project-name-error"
          />
          <FieldError id="project-name-error" message={errors.name} />
        </div>
        <div>
          <Label htmlFor="project-description">{t("Description")}</Label>
          <Textarea
            id="project-description"
            value={formData.description}
            onChange={(e) => updateField("description", e.target.value)}
            rows={3}
          />
        </div>
        <div>
          <Label htmlFor="project-status">{t("Status")}</Label>
          <Select value={formData.status} onValueChange={(value) => updateField("status", value as ProjectStatus)}>
            <SelectTrigger id="project-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROJECT_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {tCapitalized(status)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="project-start">{t("Start Date")}</Label>
            <Input
              id="project-start"
              type="date"
              value={formData.startDate}
              onChange={(e) => updateField("startDate", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="project-end">{t("End Date")}</Label>
            <Input
              id="project-end"
              type="date"
              value={formData.endDate}
              onChange={(e) => updateField("endDate", e.target.value)}
              aria-invalid={!!errors.endDate}
              aria-describedby="project-end-error"
            />
            <FieldError id="project-end-error" message={errors.endDate} />
          </div>
        </div>
        {canChooseManager && (
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("Person in charge")}</p>
            <p className="text-sm text-muted-foreground">
              {t("They can edit this project, its participants and its activities.")}
            </p>
            {formData.manager ? (
              <div className="flex items-center justify-between rounded-md border px-3 py-1">
                <span className="min-w-0 break-words text-sm">{formData.manager.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => updateField("manager", null)}
                  aria-label={t("Remove {name}", { name: formData.manager.name })}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <SearchPicker
                label={t("Person in charge")}
                placeholder={t("Search users by name...")}
                emptyText={managerSearch.trim() ? t("No people found.") : t("Type a name to search.")}
                search={managerSearch}
                onSearchChange={setManagerSearch}
                options={managers}
                onSelect={({ id, name }) => {
                  updateField("manager", { id, name });
                  setManagerSearch("");
                }}
              />
            )}
          </div>
        )}
      </div>
    </FormModal>
  );
};
