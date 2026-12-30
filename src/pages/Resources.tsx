import { useState } from "react";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Filter, FileText, Download, BookOpen, Video, Plus } from "lucide-react";
import UploadResourceModal from "@/components/modals/UploadResourceModal";
import { ResourceCard } from "@/components/resources/ResourceCard";
import { Spinner } from "@/components/Spinner";
import { useToast } from "@/hooks/use-toast";
import { useResourceCategory } from "@/hooks/resource/category/useResourceCategory";
import { useResourceType } from "@/hooks/resource/resource-type/userResourceType";
import { PageControls } from "@/components/common/PageControls";
import { useListState } from "@/hooks/common/useListState";
import { useResource, useResourceSummary } from "@/hooks/resource/useResource";
import { Resource, ResourceSummary } from "@/types/resource";
import useDownloadResource from "@/hooks/resource/useDownloadResource";
import { useDeleteResource } from "@/hooks/resource/useDeleteResource";
import { useSetResourceRestricted } from "@/hooks/resource/useSetResourceRestricted";
import { useAuth } from "@/contexts/AuthContext";
import { isCoordinator, isLegal } from "@/config/permissions";
import { useConfirmDialog } from "@/hooks/common/useConfirmDialog";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { getPreviewUrl } from "@/services/resourceService";
import { getApiErrorMessage } from "@/lib/apiError";
import { t, tCapitalized } from "@/i18n";

const ALL = "all";
const RESOURCES_PER_PAGE = 10;
// Formatos que el navegador muestra sin ejecutar nada
const PREVIEWABLE = ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"];
const PREVIEW_LIFETIME = 60 * 1000;

const parseTags = (tags: string | null): string[] => {
  try {
    const parsed: unknown = JSON.parse(tags || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

const Resources = () => {
  const { toast } = useToast();
  const { searchTerm, setSearchTerm, search, page, setPage } = useListState();
  const [filterBy, setFilterByState] = useState(ALL);
  const [tab, setTabState] = useState(ALL);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const { data: categories = [] } = useResourceCategory();
  const { data: types = [] } = useResourceType();
  const filters = { search, categoryId: filterBy === ALL ? undefined : filterBy };
  const { data, isLoading, isError } = useResource({
    ...filters,
    resourceTypeId: tab === ALL ? undefined : tab,
    page,
    pageSize: RESOURCES_PER_PAGE,
  });
  const resources = data?.items ?? [];
  const { data: summary } = useResourceSummary();
  const { data: matching } = useResourceSummary(filters);
  const download = useDownloadResource();
  const confirmDialog = useConfirmDialog();
  const deleteResource = useDeleteResource();
  const setRestricted = useSetResourceRestricted();
  const { user } = useAuth();
  const canManage = isCoordinator(user?.role);
  const legal = isLegal(user?.role);

  // La API deja a un coordinador borrar cualquiera; la pantalla solo ofrece los propios
  const canDelete = (resource: Resource) =>
    resource.userId === user?.id && (canManage || (legal && resource.restricted));

  const handlePreview = async (resource: Resource) => {
    // La pestaña se abre ya, dentro del clic, para que el navegador no la bloquee.
    const tab = window.open("", "_blank");
    if (!tab) {
      toast({
        title: t("Preview Blocked"),
        description: t("Allow pop-ups for this site to preview resources."),
        variant: "destructive",
      });
      return;
    }
    tab.opener = null;
    try {
      const url = await getPreviewUrl(resource);
      tab.location.replace(url);
      setTimeout(() => URL.revokeObjectURL(url), PREVIEW_LIFETIME);
    } catch {
      tab.close();
      toast({
        title: t("Preview Failed"),
        description: t("Could not open \"{name}\".", { name: resource.filename }),
        variant: "destructive",
      });
    }
  };

  const handleDelete = (resource: Resource) => {
    confirmDialog.showDialog({
      title: t("Delete Resource"),
      description: t("Are you sure you want to delete \"{name}\"? This action cannot be undone.", { name: resource.filename }),
      confirmText: t("Delete"),
      variant: "destructive",
      onConfirm: async () => {
        try {
          await deleteResource.mutateAsync(resource.id);
          toast({
            title: t("Resource Deleted"),
            description: t("Resource has been removed."),
          });
        } catch (error) {
          toast({
            title: t("Error"),
            description: getApiErrorMessage(error, t("Failed to delete resource. Please try again.")),
            variant: "destructive",
          });
        }
      },
    });
  };

  const handleToggleRestricted = (resource: Resource) => {
    const restricted = !resource.restricted;
    confirmDialog.showDialog({
      title: restricted ? t("Restrict Resource") : t("Remove Restriction"),
      description: restricted
        ? t("Only coordinators and legal will be able to see \"{name}\". Volunteers who already downloaded it keep their copy.", { name: resource.filename })
        : t("Every volunteer will be able to see and download \"{name}\".", { name: resource.filename }),
      confirmText: restricted ? t("Restrict") : t("Make visible to everyone"),
      variant: restricted ? "default" : "destructive",
      onConfirm: async () => {
        try {
          await setRestricted.mutateAsync({ id: resource.id, restricted });
          toast({ title: restricted ? t("Resource Restricted") : t("Resource Visible to Everyone") });
        } catch (error) {
          toast({
            title: t("Error"),
            description: getApiErrorMessage(error, t("Failed to update resource. Please try again.")),
            variant: "destructive",
          });
        }
      },
    });
  };

  const setFilterBy = (value: string) => {
    setFilterByState(value);
    setPage(1);
  };
  const setTab = (value: string) => {
    setTabState(value);
    setPage(1);
  };

  const typeNameOf = (resource: Resource) => types.find((t) => t.id === resource.resourceTypeId)?.name;
  const countOf = (figures: ResourceSummary, typeId: string | undefined) =>
    figures.byType.find((group) => group.resourceTypeId === typeId)?.total ?? 0;
  const countByType = (name: string) =>
    summary ? countOf(summary, types.find((type) => type.name === name)?.id) : "—";

  const tabs = [
    { value: ALL, label: t("All"), count: matching?.total },
    ...types.map((type) => ({
      value: type.id,
      label: tCapitalized(type.name),
      count: matching && countOf(matching, type.id),
    })),
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">{t("Resources")}</h1>
          <p className="text-muted-foreground mt-2">{t("Access training materials, tools, and important documents")}</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center">
                <FileText className="h-8 w-8 text-primary" />
                <div className="ml-4">
                  <p className="text-2xl font-bold text-foreground">{summary?.total ?? "—"}</p>
                  <p className="text-sm text-muted-foreground">{t("Total Resources")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center">
                <Download className="h-8 w-8 text-soft-green" />
                <div className="ml-4">
                  <p className="text-2xl font-bold text-foreground">{summary?.downloads ?? "—"}</p>
                  <p className="text-sm text-muted-foreground">{t("Total Downloads")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center">
                <BookOpen className="h-8 w-8 text-warm-accent" />
                <div className="ml-4">
                  <p className="text-2xl font-bold text-foreground">{countByType('course')}</p>
                  <p className="text-sm text-muted-foreground">{t("Training Courses")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center">
                <Video className="h-8 w-8 text-destructive" />
                <div className="ml-4">
                  <p className="text-2xl font-bold text-foreground">{countByType('video')}</p>
                  <p className="text-sm text-muted-foreground">{t("Video Resources")}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card className="shadow-card mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t("Search resources by title, description, or tags...")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterBy} onValueChange={setFilterBy}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All Categories")}</SelectItem>
                  {categories.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {tCapitalized(t.name)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {(canManage || legal) && (
                <Button
                  onClick={() => setUploadModalOpen(true)}
                  className="bg-gradient-primary hover:shadow-hover transition-smooth"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t("Upload Resource")}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Resources Tabs */}
        {isLoading ? (
          <Spinner size="lg" color="text-primary" />
        ) : isError ? (
          <p className="text-center text-destructive py-8">{t("Error loading resources")}</p>
        ) : (
          <Tabs value={tab} onValueChange={setTab} className="space-y-6">
            <TabsList className="flex h-auto w-full flex-wrap">
              {tabs.map(({ value, label, count }) => (
                <TabsTrigger key={value} value={value} className="flex-1">
                  {label} ({count ?? "—"})
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value={tab}>
              {resources.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{t("No resources found")}</p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {resources.map((resource) => (
                    <ResourceCard
                      key={resource.id}
                      resource={resource}
                      tags={parseTags(resource.tags)}
                      typeName={typeNameOf(resource)}
                      categoryName={categories.find((c) => c.id === resource.categoryId)?.name}
                      canPreview={PREVIEWABLE.includes(resource.mimetype)}
                      canDelete={canDelete(resource)}
                      canRestrict={canManage}
                      isDownloading={download.isPending && download.variables?.id === resource.id}
                      onPreview={() => handlePreview(resource)}
                      onDownload={() => download.mutate(resource)}
                      onDelete={() => handleDelete(resource)}
                      onToggleRestricted={() => handleToggleRestricted(resource)}
                    />
                  ))}
                </div>
              )}
              <PageControls pagination={data?.pagination} onPageChange={setPage} />
            </TabsContent>
          </Tabs>
        )}
      </main>
      
      <UploadResourceModal 
        open={uploadModalOpen}
        onOpenChange={setUploadModalOpen}
        categories={categories}
        types={types}
        restrictedOnly={legal}
      />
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
    </div>
  );
};

export default Resources;
