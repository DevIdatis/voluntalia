import { t } from "@/i18n";
const Unauthorized = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-foreground mb-4">403</h1>
        <p className="text-xl text-muted-foreground mb-4">
          {t("You don't have permission to access this page.")}
        </p>
        <a href="/" className="text-primary underline">
          {t("Return to Home")}
        </a>
      </div>
    </div>
  );
};

export default Unauthorized;
