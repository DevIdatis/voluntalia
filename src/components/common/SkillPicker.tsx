import { useState } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSkills } from "@/hooks/skill/useSkills";
import { t } from "@/i18n";

const MAX_RESULTS = 5;

interface SkillPickerProps {
  id: string;
  /** Ids de las skills elegidas */
  value: string[];
  onChange: (skillIds: string[]) => void;
}

export const SkillPicker: React.FC<SkillPickerProps> = ({ id, value, onChange }) => {
  const { data: allSkills = [], isError } = useSkills();
  const [search, setSearch] = useState("");

  const matches = allSkills
    .filter(
      (skill) =>
        !value.includes(skill.id) &&
        skill.name.toLowerCase().includes(search.trim().toLowerCase())
    )
    .slice(0, MAX_RESULTS);

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{t("Search Skills")}</Label>
      <div className="relative">
        <Input
          id={id}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("Type to search skills...")}
          autoComplete="off"
        />
        {search.trim() && (
          <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-60 overflow-y-auto">
            {matches.length === 0 ? (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                {isError ? t("Could not load skills") : t("No skills found")}
              </p>
            ) : (
              matches.map((skill) => (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => {
                    onChange([...value, skill.id]);
                    setSearch("");
                  }}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  {skill.name}
                </button>
              ))
            )}
          </div>
        )}
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {allSkills
            .filter((skill) => value.includes(skill.id))
            .map((skill) => (
              <Badge key={skill.id} variant="secondary" className="flex items-center gap-1">
                {skill.name}
                <button
                  type="button"
                  aria-label={t("Remove {name}", { name: skill.name })}
                  onClick={() => onChange(value.filter((skillId) => skillId !== skill.id))}
                  className="ml-1 hover:bg-destructive/20 rounded-full"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
        </div>
      )}
    </div>
  );
};
