import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { X, Upload, FileText, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ResourceCategory, ResourceType } from "@/types/resource";
import { useUploadResource } from "@/hooks/resource/useUploadResource";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatFileSize } from "@/lib/utils";
import { t, tCapitalized } from "@/i18n";

// Límites de la API (src/middleware/uploads.js y documentValidators.js)
const EXTENSIONS = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "png", "jpg", "jpeg", "webp", "txt"];
const TEMPLATE_EXTENSIONS = ["xls", "xlsx", "docx", "pptx"];
const MAX_FILE_SIZE = 20 * 1024 * 1024;

const emptyForm = { title: "", description: "", category: "", type: "", restricted: false };

const getExtension = (fileName: string) => fileName.split(".").pop()?.toLowerCase() ?? "";

interface UploadResourceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: ResourceCategory[];
  types: ResourceType[];
  /** El usuario no puede subir documentos visibles para todos. */
  restrictedOnly?: boolean;
}

const UploadResourceModal = ({ open, onOpenChange, categories, types, restrictedOnly = false }: UploadResourceModalProps) => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadResource = useUploadResource();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [formData, setFormData] = useState(emptyForm);

  const restricted = restrictedOnly || formData.restricted;

  const showError = (title: string, description: string) =>
    toast({ title, description, variant: "destructive" });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permite volver a elegir el mismo archivo
    if (!file) return;

    const extension = getExtension(file.name);
    if (!EXTENSIONS.includes(extension)) {
      showError(t("Unsupported File"), t("Allowed formats: {name}.", { name: EXTENSIONS.join(", ").toUpperCase() }));
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      showError(t("File Too Large"), t("The maximum size is {name}.", { name: formatFileSize(MAX_FILE_SIZE) }));
      return;
    }

    setSelectedFile(file);
    const typeName = TEMPLATE_EXTENSIONS.includes(extension) ? "template" : "document";
    setFormData((prev) => ({
      ...prev,
      type: types.find((t) => t.name === typeName)?.id ?? prev.type,
      title: prev.title || file.name.replace(/\.[^.]+$/, ""),
    }));
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setTags([]);
    setNewTag("");
    setSelectedFile(null);
    setUploadProgress(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showError(t("File Required"), t("Please select a file to upload."));
      return;
    }
    if (!formData.category || !formData.type) {
      showError(t("Missing Details"), t("Please select a category and a resource type."));
      return;
    }

    setUploadProgress(0);
    try {
      await uploadResource.mutateAsync({
        file: selectedFile,
        title: formData.title,
        description: formData.description,
        resourceTypeId: formData.type,
        categoryId: formData.category,
        format: getExtension(selectedFile.name),
        type: types.find((t) => t.id === formData.type)?.name ?? "document",
        tags,
        restricted,
        onProgress: setUploadProgress,
      });
      toast({
        title: t("Resource Uploaded Successfully"),
        description: t("Resource has been uploaded and is now available."),
      });
      onOpenChange(false);
      resetForm();
    } catch (error) {
      showError(t("Upload Failed"), getApiErrorMessage(error, t("Failed to upload resource. Please try again.")));
    }
  };

  const addTag = () => {
    const tag = newTag.trim();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setNewTag("");
    }
  };

  const isUploading = uploadResource.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("Upload Resource")}</DialogTitle>
          <DialogDescription>
            {restrictedOnly
              ? t("Store a document that only coordinators and legal can see.")
              : t("Share a document or training material with the volunteer community.")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Upload */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="file">{t("File Upload *")}</Label>
              <button
                type="button"
                className="w-full border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-smooth"
                onClick={() => fileInputRef.current?.click()}
              >
                {selectedFile ? (
                  <span className="block space-y-2">
                    <FileText className="h-12 w-12 text-primary mx-auto" />
                    <span className="block font-medium break-all">{selectedFile.name}</span>
                    <span className="block text-sm text-muted-foreground">{formatFileSize(selectedFile.size)}</span>
                  </span>
                ) : (
                  <span className="block space-y-2">
                    <Upload className="h-12 w-12 text-muted-foreground mx-auto" />
                    <span className="block text-lg font-medium">{t("Click to upload a file")}</span>
                    <span className="block text-sm text-muted-foreground">
                      {t("Supports PDF, Word, Excel, PowerPoint, images and TXT, up to {size}", {
                        size: formatFileSize(MAX_FILE_SIZE),
                      })}
                    </span>
                  </span>
                )}
              </button>
              <input
                id="file"
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                accept={EXTENSIONS.map((extension) => `.${extension}`).join(",")}
                className="hidden"
              />
            </div>

            {isUploading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>{t("Uploading...")}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="w-full" />
              </div>
            )}
          </div>

          {/* Resource Details */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">{t("Resource Details")}</h3>

            <div className="space-y-2">
              <Label htmlFor="title">{t("Title *")}</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder={t("Enter resource title...")}
                maxLength={200}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t("Description *")}</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder={t("Describe what this resource contains and how it helps volunteers...")}
                rows={3}
                maxLength={255}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">{t("Category *")}</Label>
                <Select value={formData.category} onValueChange={(category) => setFormData({ ...formData, category })}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder={t("Select category")} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {tCapitalized(category.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">{t("Resource Type *")}</Label>
                <Select value={formData.type} onValueChange={(type) => setFormData({ ...formData, type })}>
                  <SelectTrigger id="type">
                    <SelectValue placeholder={t("Select type")} />
                  </SelectTrigger>
                  <SelectContent>
                    {types.map((type) => (
                      <SelectItem key={type.id} value={type.id}>
                        {tCapitalized(type.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex items-start space-x-2">
            <Checkbox
              id="restricted"
              className="mt-0.5"
              checked={restricted}
              disabled={restrictedOnly}
              onCheckedChange={(checked) => setFormData({ ...formData, restricted: checked === true })}
              aria-describedby="restricted-help"
            />
            <div>
              <Label htmlFor="restricted">{t("Restricted")}</Label>
              <p id="restricted-help" className="text-sm text-muted-foreground">
                {t("Only coordinators and legal can see it. The category does not restrict a document.")}
              </p>
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label htmlFor="tags">{t("Tags")}</Label>
            <div className="flex space-x-2">
              <Input
                id="tags"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder={t("Add tags...")}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  addTag();
                }}
              />
              <Button type="button" onClick={addTag} variant="outline" aria-label={t("Add tag")}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="flex items-center space-x-1">
                    <span>{tag}</span>
                    <button
                      type="button"
                      aria-label={t("Remove {name}", { name: tag })}
                      onClick={() => setTags(tags.filter((t) => t !== tag))}
                      className="ml-1 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={isUploading || !selectedFile} className="bg-gradient-primary">
              {isUploading ? t("Uploading...") : t("Upload Resource")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default UploadResourceModal;
