import { useState } from "react";
import { Edit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SkillPicker } from "@/components/common/SkillPicker";
import { useToast } from "@/hooks/use-toast";
import { useUpdateProfile } from "@/hooks/user/useUpdateProfile";
import { getApiErrorMessage } from "@/lib/apiError";
import { Skill } from "@/types/skill";
import { t } from "@/i18n";

export const SkillsCard = ({ skills }: { skills: Skill[] }) => {
  const { toast } = useToast();
  const updateProfile = useUpdateProfile();
  // null cuando no se está editando
  const [selected, setSelected] = useState<string[] | null>(null);

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({ skills: selected });
      setSelected(null);
      toast({ title: t("Skills updated") });
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to update your skills. Please try again.")),
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{t("Skills & Interests")}</CardTitle>
            <CardDescription>{t("Your volunteer skills and areas of interest")}</CardDescription>
          </div>
          {selected === null && (
            <Button variant="outline" size="sm" onClick={() => setSelected(skills.map((skill) => skill.id))}>
              <Edit className="h-4 w-4 mr-2" />
              {t("Edit Skills")}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {selected !== null ? (
          <div className="space-y-4">
            <SkillPicker id="profile-skills" value={selected} onChange={setSelected} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSelected(null)}>
                {t("Cancel")}
              </Button>
              <Button onClick={handleSave} disabled={updateProfile.isPending}>
                {updateProfile.isPending ? t("Saving...") : t("Save")}
              </Button>
            </div>
          </div>
        ) : skills.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("No skills assigned yet.")}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <Badge key={skill.id} variant="secondary" className="px-3 py-1">
                {skill.name}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
