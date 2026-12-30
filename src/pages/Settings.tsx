import { useEffect, useState } from "react";
import { ChangePasswordCard } from "@/components/ChangePasswordCard";
import { Navigation } from "@/components/Navigation";
import { useTheme } from "@/contexts/ThemeContext";
import { useCurrentUser } from "@/hooks/user/useCurrentUser";
import { usePreferences } from "@/hooks/preferences/usePreferences";
import { useUpdatePreferences } from "@/hooks/preferences/useUpdatePreferences";
import { useToast } from "@/hooks/use-toast";
import { DATE_FORMATS, getLocaleSettings, t } from "@/i18n";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDate } from "@/lib/formatDate";
import { UpdateUserPreferencesDTO, UserPreferences } from "@/types/preferences";
import { LoadError } from "@/components/common/LoadError";
import { formatPhoneNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Bell, Palette, Save } from "lucide-react";

const Settings = () => {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const { data: userData } = useCurrentUser();
  const user = userData?.user;

  const { data: preferences, isError, refetch } = usePreferences();
  const updatePreferences = useUpdatePreferences();
  const [form, setForm] = useState<UserPreferences>({
    emailNotifications: true,
    ...getLocaleSettings(),
  });

  // Sincroniza el formulario local cuando llegan las preferencias reales del backend
  useEffect(() => {
    if (preferences) setForm(preferences);
  }, [preferences]);

  const save = async (changes: UpdateUserPreferencesDTO) => {
    try {
      await updatePreferences.mutateAsync(changes);
      toast({ title: t("Preferences saved"), description: t("Your preferences were updated.") });
    } catch (error) {
      toast({
        title: t("Error"),
        description: getApiErrorMessage(error, t("Failed to save preferences.")),
        variant: "destructive",
      });
    }
  };

  const loadError = isError && (
    <LoadError message={t("Could not load your preferences.")} onRetry={() => refetch()} />
  );

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">{t("Settings")}</h1>
          <p className="text-muted-foreground mt-2">{t("Manage your account preferences")}</p>
        </div>

        <Tabs defaultValue="account" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="account" className="flex items-center space-x-2">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">{t("Account")}</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center space-x-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">{t("Notifications")}</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center space-x-2">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">{t("Appearance")}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="account">
            <div className="space-y-6">
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle>{t("Profile Information")}</CardTitle>
                  <CardDescription>{t("Your personal information on file")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">{t("Name")}</Label>
                      <Input id="name" value={user?.name || ""} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">{t("Email Address")}</Label>
                      <Input id="email" type="email" value={user?.email || ""} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">{t("Phone Number")}</Label>
                      <Input id="phone" value={formatPhoneNumber(user?.phone || "")} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="location">{t("Location")}</Label>
                      <Input id="location" value={`${user?.city || ""}, ${user?.country || ""}`} readOnly />
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t("To update this information, visit your Profile page.")}
                  </p>
                </CardContent>
              </Card>

              <ChangePasswordCard />
            </div>
          </TabsContent>

          <TabsContent value="notifications">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>{t("Notification Preferences")}</CardTitle>
                <CardDescription>{t("Notifications always appear in the application")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {loadError}
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="email-notifications">{t("Email Notifications")}</Label>
                    <p id="email-notifications-help" className="text-sm text-muted-foreground">
                      {t("Also receive by email the notifications sent by coordinators")}
                    </p>
                  </div>
                  <Switch
                    id="email-notifications"
                    aria-describedby="email-notifications-help"
                    checked={form.emailNotifications}
                    disabled={!preferences}
                    onCheckedChange={(checked) =>
                      setForm((prev) => ({ ...prev, emailNotifications: checked }))
                    }
                  />
                </div>

                <Button
                  className="bg-gradient-primary hover:shadow-hover transition-smooth"
                  onClick={() => save({ emailNotifications: form.emailNotifications })}
                  disabled={!preferences || updatePreferences.isPending}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {t("Save Preferences")}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>{t("Appearance")}</CardTitle>
                <CardDescription>{t("Customize how the application looks")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {loadError}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="theme">{t("Theme")}</Label>
                    <Select value={theme} onValueChange={(value) => setTheme(value as "light" | "dark" | "system")}>
                      <SelectTrigger id="theme">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">{t("Light")}</SelectItem>
                        <SelectItem value="dark">{t("Dark")}</SelectItem>
                        <SelectItem value="system">{t("System")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="language">{t("Language")}</Label>
                    <Select
                      value={form.language}
                      onValueChange={(value) =>
                        setForm((prev) => ({ ...prev, language: value as UserPreferences["language"] }))
                      }
                    >
                      <SelectTrigger id="language">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">{t("Automatic (browser language)")}</SelectItem>
                        <SelectItem value="en" lang="en">English</SelectItem>
                        <SelectItem value="es" lang="es">Español</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dateFormat">{t("Date Format")}</Label>
                    <Select
                      value={form.dateFormat}
                      onValueChange={(value) =>
                        setForm((prev) => ({ ...prev, dateFormat: value as UserPreferences["dateFormat"] }))
                      }
                    >
                      <SelectTrigger id="dateFormat">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">
                          {t("Automatic ({name})", {
                            name: formatDate(new Date(), { format: "medium", dateFormat: "auto" }),
                          })}
                        </SelectItem>
                        {DATE_FORMATS.filter((format) => format !== "auto").map((format) => (
                          <SelectItem key={format} value={format}>{format}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button
                  className="bg-gradient-primary hover:shadow-hover transition-smooth"
                  onClick={() => save({ language: form.language, dateFormat: form.dateFormat })}
                  disabled={!preferences || updatePreferences.isPending}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {t("Save Preferences")}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Settings;
