import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Clock, Plus, Edit, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { PageLayout } from "@/components/common/PageLayout";
import { StatsGrid } from "@/components/common/StatsGrid";
import { SearchFilterBar } from "@/components/common/SearchFilterBar";
import { PageControls } from "@/components/common/PageControls";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { formatDate } from "@/lib/formatDate";
import { MAX_WEEKLY_HOURS } from "@/lib/weeklyHours";
import { Spinner } from "@/components/Spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PENDING_PER_PAGE, PendingHoursList } from "@/components/hours/PendingHoursList";
import { useAuth } from "@/contexts/AuthContext";
import { isCoordinator } from "@/config/permissions";
import { useHoursPage } from "@/hooks/pages/useHoursPage";
import { usePendingWorkLogs } from "@/hooks/workLog/usePendingWorkLogs";
import { useSearchParams } from "react-router-dom";
import { t, tData, tHours } from "@/i18n";

const MyHours: React.FC = () => {
  const {
    // Data
    activities,
    isLoading,
    error,
    stats,
    filterOptions,
    entries,
    
    // Search, filter and pagination
    searchTerm,
    setSearchTerm,
    status,
    setStatus,
    pagination,
    setPage,
    
    // Modal and form
    logHoursModal,
    confirmDialog,
    form,
    editingEntry,
    lastDay,
    week,
    
    // Actions
    handleSubmitHours,
    handleEditEntry,
    handleDeleteEntry,
    handleLogHours,
    closeForm,
    
    // Loading states
    isSubmitting
  } = useHoursPage();

  if (isLoading) 
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner size="lg" color="text-indigo-600" />
      </div>
    );

  const isFiltered = !!searchTerm || status !== 'all';

  return (
      <>
        {/* Stats Cards */}
        <StatsGrid stats={stats} columns={4} className="mb-8" />

        {/* Search and Filters */}
        <SearchFilterBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder={t("Search hours by description or activity...")}
          filterValue={status}
          onFilterChange={setStatus}
          filterOptions={filterOptions}
          filterPlaceholder={t("All Status")}
          actions={
            <>
              <Button
                onClick={handleLogHours}
                className="bg-gradient-primary hover:shadow-hover transition-smooth"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("Log Hours")}
              </Button>
              <Dialog open={logHoursModal.isOpen} onOpenChange={(open) => !open && closeForm()}>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>{editingEntry ? t("Edit Hours") : t("Log Volunteer Hours")}</DialogTitle>
                    <DialogDescription>
                      {editingEntry ? t("Update your hour entry") : t("Record your volunteer time for approval")}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="date">{t("Week")}</Label>
                      <Input
                        id="date"
                        type="date"
                        max={lastDay}
                        value={form.formData.date}
                        onChange={(e) => form.updateField('date', e.target.value)}
                        aria-describedby="date-help"
                      />
                      <p id="date-help" className="text-sm text-muted-foreground">
                        {week
                          ? t("Saved in the week of Monday, {name}", { name: formatDate(week.start, { format: 'medium' }) })
                          : t("Choose any day of the week")}
                      </p>
                      {form.errors.date && (
                        <p className="text-sm text-destructive">{form.errors.date}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="hours">{t("Hours Worked")}</Label>
                      <Input
                        id="hours"
                        type="number"
                        step="0.5"
                        min="0"
                        placeholder={t("e.g. 4.5")}
                        value={form.formData.hours}
                        onChange={(e) => form.updateField('hours', e.target.value)}
                        aria-describedby="hours-help"
                      />
                      <p id="hours-help" className="text-sm text-muted-foreground">
                        {week && week.hoursLeft !== undefined
                          ? t("Up to {left} available (limit: {limit} per week)", {
                              left: week.hoursLeft,
                              limit: MAX_WEEKLY_HOURS,
                            })
                          : t("Limit: {name} per week", { name: MAX_WEEKLY_HOURS })}
                      </p>
                      {form.errors.hours && (
                        <p className="text-sm text-destructive">{form.errors.hours}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="activity">{t("Activity (Optional)")}</Label>
                      <Select
                        value={form.formData.activity?.id ? String(form.formData.activity.id) : 'none'}
                        onValueChange={(value) =>
                          form.updateField('activity',
                            value === 'none'
                              ? null
                              : activities.find((a) => String(a.id) === value) ?? null
                          )
                        }
                      >
                        <SelectTrigger id="activity">
                          <SelectValue placeholder={t("Select an activity")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{t("No specific activity")}</SelectItem>
                          {activities.map((act) => (
                            <SelectItem key={act.id} value={String(act.id)}>
                              {act.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">{t("Description")}</Label>
                      <Textarea
                        id="description"
                        placeholder={t("Describe what you did during your volunteer time...")}
                        value={form.formData.description}
                        onChange={(e) => form.updateField('description', e.target.value)}
                        rows={3}
                      />
                      {form.errors.description && (
                        <p className="text-sm text-destructive">{form.errors.description}</p>
                      )}
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={closeForm}>
                      {t("Cancel")}
                    </Button>
                    <Button 
                      onClick={handleSubmitHours}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? t("Saving...") : (editingEntry ? t("Update Hours") : t("Log Hours"))}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          }
          className="mb-6"
        />

        {/* Hours Entries */}
        <div className="space-y-4">
          {entries.map((entry) => (
            <Card key={entry.id} className="shadow-card hover:shadow-hover transition-smooth">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Clock className="h-5 w-5 text-primary" />
                      {t("{hours} - Week of {date}", {
                        hours: tHours(entry.hours),
                        date: formatDate(entry.weekStart, { format: 'medium' }),
                      })}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {entry.activity && `• ${entry.activity.title}`}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={
                        entry.status === 'approved' ? 'default' : 
                        entry.status === 'pending' ? 'secondary' : 
                        'destructive'
                      }
                    >
                      {tData(entry.status || 'pending')}
                    </Badge>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleEditEntry(entry)}
                      aria-label={t("Edit entry")}
                      disabled={entry.status === 'approved'}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleDeleteEntry(entry)}
                      aria-label={t("Delete entry")}
                      disabled={entry.status === 'approved'}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{entry.notes}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <PageControls pagination={pagination} onPageChange={setPage} />

        {error && <p className="text-destructive">{t("Error loading hours")}</p>}

        {!error && entries.length === 0 && (
          <Card className="shadow-card">
            <CardContent className="p-8 text-center">
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-medium mb-2">
                {isFiltered
                  ? t("No hours found")
                  : t("No hours logged yet")
                }
              </p>
              <p className="text-muted-foreground">
                {isFiltered
                  ? t("Try adjusting your search or filter criteria.")
                  : t("Start by logging your first volunteer hours!")
                }
              </p>
            </CardContent>
          </Card>
        )}
        <ConfirmDialog
          isOpen={confirmDialog.isOpen}
          onClose={confirmDialog.hideDialog}
          onConfirm={confirmDialog.handleConfirm}
          isLoading={confirmDialog.isConfirming}
          title={confirmDialog.data?.title ?? ''}
          description={confirmDialog.data?.description ?? ''}
          confirmText={confirmDialog.data?.confirmText}
          cancelText={confirmDialog.data?.cancelText}
          variant={confirmDialog.data?.variant}
        />
      </>
  );
};

const Hours: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canReview = isCoordinator(user?.role);
  const { data: pending } = usePendingWorkLogs({ page: 1, pageSize: PENDING_PER_PAGE }, canReview);

  return (
    <PageLayout
      title={t("Volunteer Hours")}
      description={t("Track and manage your volunteer time contributions")}
    >
      {canReview ? (
        <Tabs
          value={searchParams.get("view") === "pending" ? "pending" : "mine"}
          onValueChange={(view) =>
            setSearchParams(view === "pending" ? { view } : {}, { replace: true })
          }
        >
          <TabsList className="mb-6">
            <TabsTrigger value="mine">{t("My Hours")}</TabsTrigger>
            <TabsTrigger value="pending">
              {pending ? t("To Review ({count})", { count: pending.pagination.total }) : t("To Review")}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="mine">
            <MyHours />
          </TabsContent>
          <TabsContent value="pending">
            <PendingHoursList />
          </TabsContent>
        </Tabs>
      ) : (
        <MyHours />
      )}
    </PageLayout>
  );
};

export default Hours;
