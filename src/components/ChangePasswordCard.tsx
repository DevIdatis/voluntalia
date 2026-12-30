import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { t } from "@/i18n";

export const ChangePasswordCard = () => (
  <Card className="shadow-card">
    <CardHeader>
      <CardTitle>{t("Password")}</CardTitle>
      <CardDescription>{t("Changing it closes your sessions on other devices")}</CardDescription>
    </CardHeader>
    <CardContent>
      <ChangePasswordForm />
    </CardContent>
  </Card>
);
