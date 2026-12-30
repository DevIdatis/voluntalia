import { Component, ReactNode } from "react";
import { LoadError } from "@/components/common/LoadError";
import { t } from "@/i18n";

/**
 * Evita la pantalla en blanco si una página falla. El caso habitual es una pestaña
 * abierta desde antes de publicar una versión: sus archivos ya no existen y basta con recargar.
 */
export class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-screen flex items-center justify-center bg-background px-4">
        <LoadError
          message={t("This page could not be loaded.")}
          onRetry={() => window.location.reload()}
        />
      </main>
    );
  }
}
