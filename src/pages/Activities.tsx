import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Loader2, Award } from 'lucide-react';
import { PageLayout } from '@/components/common/PageLayout';
import { StatsGrid } from '@/components/common/StatsGrid';
import { SearchFilterBar } from '@/components/common/SearchFilterBar';
import { FormModal } from '@/components/common/FormModal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useActivitiesPage } from '@/hooks/pages/useActivitiesPage';
import { formatDate, todayISO } from '@/lib/formatDate';
import { ManageSkillsModal } from '@/components/modals/ManageSkillsModal';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { t } from '@/i18n';

export default function Activities() {
  const [skillsModalOpen, setSkillsModalOpen] = useState(false);
  const {
    // Data
    isLoading,
    error,
    stats,
    data: activities,

    // Search and filter
    searchAndFilter,

    // Pagination
    totalItems,
    totalPages,
    currentPage,
    startIndex,
    setCurrentPage,

    // Modals
    createModal,
    editModal,
    confirmDialog,
    showVolunteersModal,

    // Form
    form,

    // Actions
    handleCreate,
    handleEdit,
    handleUpdate,
    handleDelete,
    handleModalClose,
    handleShowVolunteers,

    // Loading states
    isCreating,
    isUpdating,
  } = useActivitiesPage();

  return (
    <PageLayout
      title={t("Activities Management")}
      description={t("Manage volunteer activities and tasks")}
    >
      {/* Stats */}
      <StatsGrid stats={stats} columns={3} className="mb-6" />

      {/* Search and Filter */}
      <SearchFilterBar
        searchTerm={searchAndFilter.searchTerm}
        onSearchChange={searchAndFilter.setSearchTerm}
        searchPlaceholder={t("Search activities...")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setSkillsModalOpen(true)}
              className="shadow-soft"
            >
              <Award className="h-4 w-4 mr-2" />
              {t("Manage Skills")}
            </Button>
            <Button
              onClick={() => createModal.openModal()}
              className="shadow-soft"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t("Add Activity")}
            </Button>
          </div>
        }
        className="mb-6"
      />

      {/* Activities Table */}
      <Card className="shadow-soft border-accent/20">
        <CardHeader>
          <CardTitle>{t("Activities List")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : error ? (
            <p className="text-center text-destructive py-8">
              {t("Error loading activities")}
            </p>
          ) : searchAndFilter.filteredData.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {searchAndFilter.searchTerm
                  ? t("No activities found matching your search.")
                  : t("No activities available.")}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("Name")}</TableHead>
                  <TableHead>{t("Description")}</TableHead>
                  <TableHead>{t("Date")}</TableHead>
                  <TableHead>{t("Volunteers")}</TableHead>
                  <TableHead>{t("Status")}</TableHead>
                  <TableHead className="text-right">{t("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell className="font-medium">
                      {activity.title}
                    </TableCell>
                    <TableCell>
                      {activity.description ? (
                        <span className="text-sm text-muted-foreground">
                          {activity.description.length > 50
                            ? `${activity.description.substring(0, 50)}...`
                            : activity.description}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">
                          {t("No description")}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(activity.date, { format: 'medium' })}
                    </TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => handleShowVolunteers(activity)}
                        aria-label={t("Show volunteers for {name}", { name: activity.title })}
                      >
                        <Badge variant="default">
                          {activity.totalVolunteers}
                        </Badge>
                      </button>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {activity.date >= todayISO() ? t("Upcoming") : t("Finished")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-2 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(activity)}
                          aria-label={t("Edit {name}", { name: activity.title })}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(activity)}
                          aria-label={t("Delete {name}", { name: activity.title })}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentPage(Math.max(1, currentPage - 1));
                  }}
                />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <PaginationItem key={page}>
                  <PaginationLink
                    href="#"
                    isActive={page === currentPage}
                    onClick={(e) => {
                      e.preventDefault();
                      setCurrentPage(page);
                    }}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setCurrentPage(Math.min(totalPages, currentPage + 1));
                  }}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}


      {/* Create Activity Modal */}
      <FormModal
        isOpen={createModal.isOpen}
        onClose={() => {
          createModal.closeModal();
          handleModalClose();
        }}
        onSubmit={handleCreate}
        title={t("Create New Activity")}
        submitText={t("Create Activity")}
        isLoading={isCreating}
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="name">{t("Activity Name *")}</Label>
            <Input
              id="name"
              value={form.formData.name}
              onChange={(e) => form.updateField('name', e.target.value)}
              placeholder={t("Enter activity name")}
            />
            {form.errors.name && (
              <p className="text-sm text-destructive mt-1">
                {form.errors.name}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="date">{t("Date *")}</Label>
            <Input
              id="date"
              type="date"
              value={form.formData.date}
              onChange={(e) => form.updateField('date', e.target.value)}
            />
            {form.errors.date && (
              <p className="text-sm text-destructive mt-1">
                {form.errors.date}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="description">{t("Description")}</Label>
            <Textarea
              id="description"
              value={form.formData.description}
              onChange={(e) => form.updateField('description', e.target.value)}
              placeholder={t("Enter activity description (optional)")}
              rows={3}
            />
          </div>
        </div>
      </FormModal>

      {/* Edit Activity Modal */}
      <FormModal
        isOpen={editModal.isOpen}
        onClose={() => {
          editModal.closeModal();
          handleModalClose();
        }}
        onSubmit={handleUpdate}
        title={t("Edit Activity")}
        submitText={t("Update Activity")}
        isLoading={isUpdating}
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="edit-name">{t("Activity Name *")}</Label>
            <Input
              id="edit-name"
              value={form.formData.name}
              onChange={(e) => form.updateField('name', e.target.value)}
              placeholder={t("Enter activity name")}
            />
            {form.errors.name && (
              <p className="text-sm text-destructive mt-1">
                {form.errors.name}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="edit-date">{t("Date *")}</Label>
            <Input
              id="edit-date"
              type="date"
              value={form.formData.date}
              onChange={(e) => form.updateField('date', e.target.value)}
            />
            {form.errors.date && (
              <p className="text-sm text-destructive mt-1">
                {form.errors.date}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="edit-description">{t("Description")}</Label>
            <Textarea
              id="edit-description"
              value={form.formData.description}
              onChange={(e) => form.updateField('description', e.target.value)}
              placeholder={t("Enter activity description (optional)")}
              rows={3}
            />
          </div>
        </div>
      </FormModal>

      {/* Show Volunteers Modal */}
      <FormModal
        onSubmit={() => {
          showVolunteersModal.closeModal();
          handleModalClose();
        }}
        isOpen={showVolunteersModal.isOpen}
        onClose={() => {
          showVolunteersModal.closeModal();
          handleModalClose();
        }}
        title={t("Volunteers for {name}", { name: showVolunteersModal.data?.title ?? '' })}
        submitText={t("Close")}
      >
        <div className="space-y-4">
          <div>
            <div className="my-6 max-w-md">
              <div className="max-h-60 overflow-y-auto">
                {!showVolunteersModal.data?.volunteers?.length && (
                  <p className="text-sm text-muted-foreground">
                    {t("No volunteers assigned yet.")}
                  </p>
                )}
                {showVolunteersModal.data?.volunteers?.map((volunteer) => (
                  <div
                    key={volunteer.id}
                    className="py-1 grid grid-cols-2 px-2 border-b last:border-0 hover:bg-accent/10"
                  >
                    <span className="text-sm text-muted-foreground">
                      {volunteer.name}
                    </span>
                    <Badge
                      variant="default"
                      className="justify-self-end cursor-pointer"
                    >
                      <span className="text-xs text-white font-bold">
                        {volunteer.email}
                      </span>
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </FormModal>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={confirmDialog.hideDialog}
        onConfirm={confirmDialog.handleConfirm}
        isLoading={confirmDialog.isConfirming}
        title={confirmDialog.data?.title || ''}
        description={confirmDialog.data?.description || ''}
        confirmText={confirmDialog.data?.confirmText}
        cancelText={confirmDialog.data?.cancelText}
        variant={confirmDialog.data?.variant}
      />
      {/* Manage Skills Modal */}
      {skillsModalOpen && (
        <ManageSkillsModal
          open={skillsModalOpen}
          onOpenChange={setSkillsModalOpen}
        />
      )}
    </PageLayout>
  );
}
