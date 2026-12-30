import { Badge } from "@/components/ui/badge";
import { ProjectStatus } from "@/types/project";
import { tCapitalized } from "@/i18n";

const VARIANTS = {
  planned: "outline",
  active: "default",
  completed: "secondary",
  cancelled: "destructive",
} as const;

export const ProjectStatusBadge: React.FC<{ status: ProjectStatus }> = ({ status }) => (
  <Badge variant={VARIANTS[status]}>{tCapitalized(status)}</Badge>
);
