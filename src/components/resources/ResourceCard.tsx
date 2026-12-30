import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Download, Eye, File, FileText, Lock, LockOpen, Trash2, Video } from "lucide-react";
import { formatDate } from "@/lib/formatDate";
import { formatFileSize } from "@/lib/utils";
import { Resource } from "@/types/resource";
import { t, tData } from "@/i18n";

const TYPE_ICONS = { document: FileText, video: Video, course: BookOpen, template: File };

const CATEGORY_COLORS = {
  education: "bg-blue-100 text-blue-800",
  health: "bg-green-100 text-green-800",
  legal: "bg-red-100 text-red-800",
};

interface ResourceCardProps {
  resource: Resource;
  tags: string[];
  typeName?: string;
  categoryName?: string;
  canPreview: boolean;
  canDelete: boolean;
  canRestrict: boolean;
  isDownloading: boolean;
  onPreview: () => void;
  onDownload: () => void;
  onDelete: () => void;
  onToggleRestricted: () => void;
}

export const ResourceCard: React.FC<ResourceCardProps> = ({
  resource,
  tags,
  typeName,
  categoryName,
  canPreview,
  canDelete,
  canRestrict,
  isDownloading,
  onPreview,
  onDownload,
  onDelete,
  onToggleRestricted,
}) => {
  const Icon = TYPE_ICONS[typeName] ?? FileText;
  const categoryColor = CATEGORY_COLORS[categoryName?.toLowerCase()] ?? "bg-gray-100 text-gray-800";

  return (
    <Card className="shadow-card hover:shadow-hover transition-smooth">
      <CardHeader>
        <div className="flex items-start space-x-4">
          <div className="p-2 bg-gradient-soft rounded-lg">
            <Icon className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <CardTitle className="text-lg break-words min-w-0">{resource.filename}</CardTitle>
              <div className="flex flex-wrap justify-end gap-1">
                {resource.restricted && (
                  <Badge variant="destructive">
                    <Lock className="h-3 w-3 mr-1" />
                    {t("Restricted")}
                  </Badge>
                )}
                {categoryName && (
                  <Badge variant="outline" className={categoryColor}>
                    {tData(categoryName)}
                  </Badge>
                )}
              </div>
            </div>
            <CardDescription>{resource.description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{t("Format: {name}", { name: resource.format || "-" })}</span>
            <span>{t("Size: {name}", { name: formatFileSize(resource.size) })}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{t("Downloads: {name}", { name: resource.downloads })}</span>
            <span>{t("Added: {name}", { name: formatDate(resource.createdAt) })}</span>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tags.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {canPreview && (
              <Button variant="outline" size="sm" className="flex-1" onClick={onPreview}>
                <Eye className="h-4 w-4 mr-2" />
                {t("Preview")}
              </Button>
            )}
            <Button size="sm" className="flex-1" onClick={onDownload} disabled={isDownloading}>
              <Download className="h-4 w-4 mr-2" />
              {isDownloading ? t("Downloading...") : t("Download")}
            </Button>
            {canRestrict && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleRestricted}
                aria-label={t(resource.restricted ? "Remove restriction from {name}" : "Restrict {name}", {
                  name: resource.filename,
                })}
                title={resource.restricted ? t("Remove restriction") : t("Restrict")}
              >
                {resource.restricted ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              </Button>
            )}
            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={onDelete}
                aria-label={t("Delete {name}", { name: resource.filename })}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
