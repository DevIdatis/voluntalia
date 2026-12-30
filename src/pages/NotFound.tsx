import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { t } from "@/i18n";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-foreground mb-4">404</h1>
        <p className="text-xl text-muted-foreground mb-4">{t("Oops! Page not found")}</p>
        <a href="/" className="text-primary underline">
          {t("Return to Home")}
        </a>
      </div>
    </div>
  );
};

export default NotFound;
