import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const ChangePasswordCard = () => (
  <Card className="shadow-card">
    <CardHeader>
      <CardTitle>Password</CardTitle>
      <CardDescription>Changing it closes your sessions on other devices</CardDescription>
    </CardHeader>
    <CardContent>
      <ChangePasswordForm />
    </CardContent>
  </Card>
);
