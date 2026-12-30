import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useSkills } from "@/hooks/skill/useSkills";
import { useCreateSkill } from "@/hooks/skill/useCreateSkill";
import { useUpdateSkill } from "@/hooks/skill/useUpdateSkill";
import { useDeleteSkill } from "@/hooks/skill/useDeleteSkill";
import { useConfirmDialog } from "@/hooks/common/useConfirmDialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { getApiErrorMessage } from "@/lib/apiError";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { Skill } from "@/types/skill";
import { t } from "@/i18n";

interface ManageSkillsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ManageSkillsModal = ({ open, onOpenChange }: ManageSkillsModalProps) => {
  const { toast } = useToast();
  const { data: skills = [], isLoading } = useSkills();
  const createMutation = useCreateSkill();
  const updateMutation = useUpdateSkill();
  const deleteMutation = useDeleteSkill();

  const confirmDialog = useConfirmDialog();

  const [newSkillName, setNewSkillName] = useState("");
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [editName, setEditName] = useState("");

  const handleCreate = async () => {
    if (!newSkillName.trim() || alreadyExists) return;

    createMutation.mutate(
      { name: newSkillName.trim() },
      {
        onSuccess: () => {
          toast({ title: t("Skill created successfully") });
          setNewSkillName("");
        },
        onError: (error) => {
          toast({
            title: t("Error creating skill"),
            description: getApiErrorMessage(error, t("Please try again.")),
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleUpdate = async () => {
    if (!editingSkill || !editName.trim()) return;
    const alreadyExists = skills.some(
      (skill) => skill.id !== editingSkill.id && skill.name.toLowerCase() === editName.trim().toLowerCase()
    );
    if (alreadyExists) {
      toast({
        title: t("A skill with this name already exists")})
      return;
    }
    updateMutation.mutate(
      { id: editingSkill.id, skill: { name: editName.trim() } },
      {
        onSuccess: () => {
          toast({ title: t("Skill updated successfully") });
          setEditingSkill(null);
          setEditName("");
        },
        onError: (error) => {
          toast({
            title: t("Error updating skill"),
            description: getApiErrorMessage(error, t("Please try again.")),
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleDelete = (skill: Skill) => {
    confirmDialog.showDialog({
      title: t("Delete Skill"),
      description: t("\"{name}\" will also be removed from every volunteer who has it.", { name: skill.name }),
      confirmText: t("Delete"),
      variant: "destructive",
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(skill.id);
          toast({ title: t("Skill deleted successfully") });
        } catch (error) {
          toast({
            title: t("Error deleting skill"),
            description: getApiErrorMessage(error, t("Please try again.")),
            variant: "destructive",
          });
        }
      },
    });
  };

  const startEdit = (skill: Skill) => {
    setEditingSkill(skill);
    setEditName(skill.name);
  };

  const cancelEdit = () => {
    setEditingSkill(null);
    setEditName("");
  };

  // Filtramos las skills existentes en base al input
  const filteredSkills = skills.filter((skill) =>
    skill.name.toLowerCase().includes(newSkillName.trim().toLowerCase())
  );

  // Verificamos si ya existe exactamente esa skill
  const alreadyExists = skills.some(
    (skill) => skill.name.toLowerCase() === newSkillName.trim().toLowerCase()
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("Manage Skills")}</DialogTitle>
          <DialogDescription>
            {t("Create, edit, or delete skills for volunteers")}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div>{t("Loading skills...")}</div>
        ) : (
          <div className="space-y-6">
            <div className="flex gap-2">
              <Input
                placeholder={t("Enter new skill name...")}
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              <Button
                onClick={handleCreate}
                disabled={createMutation.isPending || !newSkillName.trim() || alreadyExists}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("Add")}
              </Button>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-medium">{t("All Skills")}</h4>
              <div className="max-h-[400px] overflow-y-auto space-y-2">
                {filteredSkills.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("No matching skills. You can create this one!")}</p>
                ) : (
                  filteredSkills.map((skill) => (
                    <div key={skill.id} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                      {editingSkill?.id === skill.id ? (
                        <div className="flex items-center gap-2 flex-1">
                          <Input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="h-8"
                            onKeyDown={(e) => e.key === "Enter" && handleUpdate()}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleUpdate}
                            aria-label={t("Save")}
                            disabled={updateMutation.isPending}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={cancelEdit}
                            aria-label={t("Cancel")}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Badge variant="outline" className="text-base px-3 py-1">
                            {skill.name}
                          </Badge>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => startEdit(skill)}
                              aria-label={t("Edit {name}", { name: skill.name })}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(skill)}
                              aria-label={t("Delete {name}", { name: skill.name })}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          onClose={confirmDialog.hideDialog}
          onConfirm={confirmDialog.handleConfirm}
          isLoading={confirmDialog.isConfirming}
          title={confirmDialog.data?.title ?? ""}
          description={confirmDialog.data?.description ?? ""}
          confirmText={confirmDialog.data?.confirmText}
          variant={confirmDialog.data?.variant}
        />
      </DialogContent>
    </Dialog>
  );
};