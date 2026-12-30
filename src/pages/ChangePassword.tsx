import { Navigate } from "react-router-dom";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/i18n";

/** Primer acceso: la API no deja usar nada más hasta cambiar la contraseña inicial. */
const ChangePassword = () => {
  const { user, logout } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (!user.mustChangePassword) return <Navigate to="/" replace />;

  return (
    <main className="min-h-screen bg-gradient-soft flex items-center justify-center px-4 py-8">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader>
          <Logo />
          <CardTitle>{t("Choose your own password")}</CardTitle>
          <CardDescription>
            {t("Your initial password was created by a coordinator. Replace it to start using VoluntALIA.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ChangePasswordForm />
          <Button variant="ghost" onClick={logout}>
            {t("Sign out")}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
};

export default ChangePassword;
