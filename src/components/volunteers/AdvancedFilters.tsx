import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdvancedFilterValues } from "@/lib/volunteerFilters";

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
      label: "Role",
      options: [
        ["all", "All Roles"],
        ["VOLUNTEER", "Volunteer"],
        ["COORDINATOR", "Coordinator"],
        ["LEGAL", "Legal"],
      ],
    },
    {
      key: "hours",
      label: "Hours",
      options: [
        ["all", "All Hours"],
        ["0-50", "0-50 hours"],
        ["50-100", "51-100 hours"],
        ["100-200", "101-200 hours"],
        ["200-", "200+ hours"],
      ],
    },
    {
      key: "events",
      label: "Events",
      options: [
        ["all", "All Events"],
        ["0-10", "0-10 events"],
        ["10-20", "11-20 events"],
        ["20-", "20+ events"],
      ],
    },
    {
      key: "joined",
      label: "Join date",
      options: [
        ["all", "All Periods"],
        ["recent", "Last 3 months"],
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
