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

export const SkillsCard = ({ skills }: { skills: Skill[] }) => {
  const { toast } = useToast();
  const updateProfile = useUpdateProfile();
  // null cuando no se está editando
  const [selected, setSelected] = useState<string[] | null>(null);

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({ skills: selected });
      setSelected(null);
      toast({ title: "Skills updated" });
    } catch (error) {
      toast({
        title: "Error",
        description: getApiErrorMessage(error, "Failed to update your skills. Please try again."),
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Skills & Interests</CardTitle>
            <CardDescription>Your volunteer skills and areas of interest</CardDescription>
          </div>
          {selected === null && (
            <Button variant="outline" size="sm" onClick={() => setSelected(skills.map((skill) => skill.id))}>
              <Edit className="h-4 w-4 mr-2" />
              Edit Skills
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
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={updateProfile.isPending}>
                {updateProfile.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        ) : skills.length === 0 ? (
          <p className="text-sm text-muted-foreground">No skills assigned yet.</p>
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
