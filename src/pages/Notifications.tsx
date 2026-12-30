import { useState } from "react";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime } from "@/lib/formatDate";
import { useToast } from "@/hooks/use-toast";
import { Bell, Plus, Users, Send, User, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isCoordinator } from "@/config/permissions";
import { PageControls } from "@/components/common/PageControls";
import { useSearchParam } from "@/hooks/common/useListState";
import { useUserSearch } from "@/hooks/user/useUsers";
import { useNotifications } from "@/hooks/notification/useNotifications";
import { useSendNotification } from "@/hooks/notification/useSendNotification";
import { useMarkNotificationRead } from "@/hooks/notification/useMarkNotificationRead";
import { t } from "@/i18n";

const NOTIFICATIONS_PER_PAGE = 10;
const USER_OPTIONS = 20;

interface Recipient {
  id: string;
  name: string;
}

const Notifications = () => {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useNotifications({ page, pageSize: NOTIFICATIONS_PER_PAGE });
  const notifications = data?.items ?? [];
  const { user: currentUser } = useAuth();
  const canSend = isCoordinator(currentUser?.role);
  const sendNotification = useSendNotification();
  const markAsRead = useMarkNotificationRead();
  const { toast } = useToast();

  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  // La mutación solo refleja el último envío; esto, el conjunto
  const [isSending, setIsSending] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newNotification, setNewNotification] = useState({
    message: "",
    recipient: "everyone" as "everyone" | "specific",
    selectedUsers: [] as Recipient[],
  });

  const { selectedUsers } = newNotification;
  const isSelected = (user: Recipient) => selectedUsers.some(({ id }) => id === user.id);
  // Se piden de más para que sigan saliendo opciones al quitar las ya elegidas
  const userSearch = useUserSearch(
    useSearchParam(userSearchQuery),
    Math.min(100, USER_OPTIONS + selectedUsers.length)
  );
  const filteredUsers = userSearchQuery.trim()
    ? (userSearch.data?.items ?? []).filter((user) => !isSelected(user))
    : [];

  const handleSelectUser = ({ id, name }: Recipient) => {
    setNewNotification((prev) => ({
      ...prev,
      selectedUsers: [...prev.selectedUsers, { id, name }],
    }));
    setUserSearchQuery("");
    setShowUserDropdown(false);
  };

  const handleRemoveUser = (userId: string) => {
    setNewNotification((prev) => ({
      ...prev,
      selectedUsers: prev.selectedUsers.filter(({ id }) => id !== userId),
    }));
  };

  const closeModal = () => {
    setIsCreateDialogOpen(false);
    setNewNotification({ message: "", recipient: "everyone", selectedUsers: [] });
  };

  const handleCreateNotification = async () => {
    if (!newNotification.message.trim()) {
      toast({ title: t("Error"), description: t("Please write a message."), variant: "destructive" });
      return;
    }

    if (newNotification.recipient === "specific" && newNotification.selectedUsers.length === 0) {
      toast({ title: t("Error"), description: t("Please select at least one recipient."), variant: "destructive" });
      return;
    }

    // El backend solo admite un destinatario por envío, así que se manda una petición por usuario seleccionado.
    const receivers =
      newNotification.recipient === "everyone" ? [undefined] : selectedUsers.map(({ id }) => id);
    setIsSending(true);
    const results = await Promise.allSettled(
      receivers.map((receiverId) =>
        sendNotification.mutateAsync({ message: newNotification.message, receiverId })
      )
    );
    setIsSending(false);
    const failures = results.filter((result) => result.status === "rejected");

    if (failures.length === 0) {
      toast({ title: t("Success"), description: t("Notification sent successfully!") });
      closeModal();
      return;
    }

    // Deja seleccionados solo los que fallaron, para no repetir el envío al resto
    setNewNotification((prev) => ({
      ...prev,
      selectedUsers: prev.selectedUsers.filter((_, i) => results[i]?.status === "rejected"),
    }));
    toast({
      title: t("Error"),
      description:
        failures.length < receivers.length
          ? t("Not delivered to {failed} of {total} users. Try again to resend it to them.", {
              failed: failures.length,
              total: receivers.length,
            })
          : getApiErrorMessage(failures[0].reason, t("Failed to send notification.")),
      variant: "destructive",
    });
  };

  const unreadCount = data?.unread ?? 0;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">{t("Notifications")}</h1>
            <p className="text-muted-foreground mt-2">
              {t(
                canSend
                  ? "Manage and view all notifications ({count} unread)"
                  : "Messages from your coordinators ({count} unread)",
                { count: unreadCount }
              )}
            </p>
          </div>

          {canSend && (
            <Dialog open={isCreateDialogOpen} onOpenChange={(open) => (open ? setIsCreateDialogOpen(true) : closeModal())}>
              <DialogTrigger asChild>
                <Button className="shadow-soft">
                  <Plus className="h-4 w-4 mr-2" />
                  {t("Create Notification")}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{t("Create New Notification")}</DialogTitle>
                  <DialogDescription>
                    {t("Send a notification to users in the system.")}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="message">{t("Message *")}</Label>
                    <Textarea
                      id="message"
                      value={newNotification.message}
                      onChange={(e) => setNewNotification((prev) => ({ ...prev, message: e.target.value }))}
                      placeholder={t("Enter notification message")}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="recipient">{t("Recipients")}</Label>
                    <Select
                      value={newNotification.recipient}
                      onValueChange={(value) =>
                        setNewNotification((prev) => ({
                          ...prev,
                          recipient: value as "everyone" | "specific",
                          selectedUsers: value === "everyone" ? [] : prev.selectedUsers,
                        }))
                      }
                    >
                      <SelectTrigger id="recipient">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="everyone">{t("All volunteers")}</SelectItem>
                        <SelectItem value="specific">{t("Specific Users")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {newNotification.recipient === "specific" && (
                    <div className="space-y-3">
                      <Label>{t("Select Users")}</Label>

                      <div className="relative">
                        <div className="flex items-center border rounded-md px-3 py-2 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                          <User className="h-4 w-4 text-muted-foreground mr-2 shrink-0" />
                          <Input
                            placeholder={t("Search users by name...")}
                            value={userSearchQuery}
                            onChange={(e) => {
                              setUserSearchQuery(e.target.value);
                              setShowUserDropdown(true);
                            }}
                            onFocus={() => setShowUserDropdown(true)}
                            className="border-0 p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                          />
                        </div>

                        {showUserDropdown && filteredUsers.length > 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-48 overflow-auto">
                            {filteredUsers.map((user) => (
                              <button
                                key={user.id}
                                type="button"
                                onClick={() => handleSelectUser(user)}
                                className="w-full px-3 py-2 text-left hover:bg-accent hover:text-accent-foreground transition-colors flex items-center gap-2"
                              >
                                <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                                  {user.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="text-sm">{user.name}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {showUserDropdown && userSearchQuery.trim() && userSearch.data && filteredUsers.length === 0 && (
                          <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg p-3 text-sm text-muted-foreground">
                            {t("No users found")}
                          </div>
                        )}
                      </div>

                      {selectedUsers.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {selectedUsers.map((user) => (
                            <Badge key={user.id} variant="secondary" className="flex items-center gap-1 px-2 py-1">
                              <span>{user.name}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveUser(user.id)}
                                aria-label={t("Remove {name}", { name: user.name })}
                                className="ml-1 hover:bg-muted rounded-full p-0.5 transition-colors"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}

                      {selectedUsers.length === 0 && (
                        <p className="text-xs text-muted-foreground">
                          {t("Select at least one user to continue")}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end space-x-2 pt-4">
                    <Button variant="outline" onClick={closeModal}>
                      {t("Cancel")}
                    </Button>
                    <Button onClick={handleCreateNotification} disabled={isSending}>
                      <Send className="h-4 w-4 mr-2" />
                      {t("Send Notification")}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="space-y-4">
          {isLoading ? (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-muted-foreground py-8">{t("Loading notifications...")}</p>
              </CardContent>
            </Card>
          ) : isError ? (
            <p className="text-center text-destructive py-8">{t("Error loading notifications")}</p>
          ) : notifications.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">{t("No notifications yet")}</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            notifications.map((notification) => (
              <Card
                key={notification.id}
                className={`transition-all ${!notification.isRead ? "border-primary/50 bg-primary/5" : ""}`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3">
                      <Bell className="h-4 w-4 text-blue-600 mt-1" />
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          {!notification.isRead && <div className="w-2 h-2 bg-primary rounded-full" />}
                          <CardDescription>{notification.message}</CardDescription>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                          <span className="flex items-center space-x-1">
                            <Users className="h-3 w-3" />
                            <span>{t("From: {name}", { name: notification.senderName ?? t("Unknown") })}</span>
                          </span>
                          <span>•</span>
                          <span>{formatDateTime(notification.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    {!notification.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markAsRead.mutate(notification.id)}
                        disabled={markAsRead.isPending}
                      >
                        {t("Mark as read")}
                      </Button>
                    )}
                  </div>
                </CardHeader>
              </Card>
            ))
          )}
          <PageControls pagination={data?.pagination} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
};

export default Notifications;
