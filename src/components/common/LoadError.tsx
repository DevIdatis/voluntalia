import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LoadErrorProps {
  message: string;
  onRetry: () => void;
}

/** Aviso de que unos datos no se han podido cargar, para no confundirlo con que no haya. */
export const LoadError: React.FC<LoadErrorProps> = ({ message, onRetry }) => (
  <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
    <AlertCircle className="h-4 w-4 shrink-0" />
    <span>{message}</span>
    <Button variant="outline" size="sm" onClick={onRetry}>
      Try again
    </Button>
  </div>
);
