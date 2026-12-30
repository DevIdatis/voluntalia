import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

interface SearchPickerProps {
  /** Nombre de la lista para lectores de pantalla. */
  label: string;
  placeholder: string;
  emptyText: string;
  search: string;
  onSearchChange: (value: string) => void;
  /** Ya filtradas: la búsqueda la hace la API. */
  options: { id: string; name: string }[];
  onSelect: (option: { id: string; name: string }) => void;
}

/** Buscador con las opciones debajo, para elegir una. */
export const SearchPicker: React.FC<SearchPickerProps> = ({
  label,
  placeholder,
  emptyText,
  search,
  onSearchChange,
  options,
  onSelect,
}) => (
  <Command shouldFilter={false} label={label} className="h-auto rounded-lg border shadow-sm">
    <CommandInput placeholder={placeholder} value={search} onValueChange={onSearchChange} />
    <CommandList label={label} className="max-h-48">
      <CommandEmpty>{emptyText}</CommandEmpty>
      <CommandGroup>
        {options.map((option) => (
          <CommandItem key={option.id} value={option.id} onSelect={() => onSelect(option)}>
            {option.name}
          </CommandItem>
        ))}
      </CommandGroup>
    </CommandList>
  </Command>
);
