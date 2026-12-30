import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdvancedFilterValues } from "@/lib/volunteerFilters";
import { t } from "@/i18n";

interface AdvancedFiltersProps {
  value: AdvancedFilterValues;
  onChange: (value: AdvancedFilterValues) => void;
  /** Años en los que se ha unido alguien, del más reciente al más antiguo */
  joinYears: number[];
}

export const AdvancedFilters: React.FC<AdvancedFiltersProps> = ({ value, onChange, joinYears }) => {
  const filters: { key: keyof AdvancedFilterValues; label: string; options: [string, string][] }[] = [
    {
      key: "role",
      label: t("Role"),
      options: [
        ["all", t("All Roles")],
        ["VOLUNTEER", t("Volunteer")],
        ["COORDINATOR", t("Coordinator")],
        ["LEGAL", t("Legal")],
      ],
    },
    {
      key: "hours",
      label: t("Hours"),
      options: [
        ["all", t("All Hours")],
        ["0-50", t("{range} hours", { range: "0-50" })],
        ["50-100", t("{range} hours", { range: "51-100" })],
        ["100-200", t("{range} hours", { range: "101-200" })],
        ["200-", t("{range} hours", { range: "200+" })],
      ],
    },
    {
      key: "events",
      label: t("Events"),
      options: [
        ["all", t("All Events")],
        ["0-10", t("{range} events", { range: "0-10" })],
        ["10-20", t("{range} events", { range: "11-20" })],
        ["20-", t("{range} events", { range: "20+" })],
      ],
    },
    {
      key: "joined",
      label: t("Join date"),
      options: [
        ["all", t("All Periods")],
        ["recent", t("Last 3 months")],
        ...joinYears.map((year): [string, string] => [String(year), String(year)]),
      ],
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {filters.map(({ key, label, options }) => (
        <Select key={key} value={value[key]} onValueChange={(option) => onChange({ ...value, [key]: option })}>
          <SelectTrigger aria-label={label}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map(([option, text]) => (
              <SelectItem key={option} value={option}>
                {text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
    </div>
  );
};
