import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Trash2 } from "lucide-react";
import { User } from "@/types/user";
import { ActivityTask } from "@/types/activity";
import { t } from "@/i18n";

interface ActivityManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  volunteer: User | null;
  /** Las que coinciden con la búsqueda y no tiene asignadas. */
  activities: ActivityTask[];
  searchActivity: string;
  onSearchActivityChange: (value: string) => void;
  onAssignActivity: (userId: string, activityId: string) => void;
  onRemoveActivity: (userId: string, activityId: string) => void;
}

export const ActivityManagementModal: React.FC<ActivityManagementModalProps> = ({
  isOpen,
  onClose,
  volunteer,
  activities,
  searchActivity,
  onSearchActivityChange,
  onAssignActivity,
  onRemoveActivity
}) => {
  if (!volunteer) return null;

  // La que se acaba de asignar sigue en la lista hasta que llega la nueva
  const availableActivities = activities.filter(a =>
    !volunteer.volunteerActivities?.some(va => va.id === a.id)
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("Activities for {name}", { name: volunteer.name })}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {volunteer.volunteerActivities?.length ? (
            volunteer.volunteerActivities.map((activity) => (
              <div
                key={activity.id}
                className="flex items-center justify-between rounded-md border px-3 py-2"
              >
                <Badge variant="secondary" className="text-sm font-medium">
                  {activity.title}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                  onClick={() => onRemoveActivity(volunteer.id, activity.id)}
                  aria-label={t("Remove {name}", { name: activity.title })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">{t("No activities assigned yet.")}</p>
          )}

          <div>
            <Label>{t("Assign new activity")}</Label>
            <Command shouldFilter={false} className="rounded-lg border shadow-sm">
              <CommandInput
                placeholder={t("Search activity…")}
                value={searchActivity}
                onValueChange={onSearchActivityChange}
              />
              <CommandList label={t("Activities")}>
                <CommandEmpty>{t("No activities found.")}</CommandEmpty>
                <CommandGroup>
                  {availableActivities.map(activity => (
                      <CommandItem
                        key={activity.id}
                        value={activity.id}
                        onSelect={() => onAssignActivity(volunteer.id, activity.id)}
                      >
                        {activity.title}
                      </CommandItem>
                    ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t("Close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};