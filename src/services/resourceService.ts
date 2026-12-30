import api from "@/api/axios";
import { ENDPOINTS } from "@/api/endpoints";
import { getPage } from "@/api/getPage";
import { snakeifyKeys } from "@/lib/caseUtils";
import {
  CreateResourceWithFileDTO,
  Resource,
  ResourceCategory,
  ResourceFilters,
  ResourceSummary,
  ResourceType,
} from "@/types/resource";

export const getFiles = (filters: ResourceFilters) =>
  getPage<Resource>(ENDPOINTS.RESOURCE, "documents", filters);

export const getFileSummary = async (filters: ResourceFilters): Promise<ResourceSummary> => {
  const response = await api.get<{ summary: ResourceSummary }>(`${ENDPOINTS.RESOURCE}/summary`, {
    params: snakeifyKeys(filters),
  });
  return response.data.summary;
};

export const uploadResourceWithFile = async (
  dto: CreateResourceWithFileDTO,
  onProgress?: (percentage: number) => void
): Promise<Resource> => {
  // El interceptor no convierte FormData: las claves van ya en snake_case.
  const formData = new FormData();
  formData.append('title', dto.title);
  formData.append('description', dto.description);
  formData.append('resource_type_id', dto.resourceTypeId);
  formData.append('category_id', dto.categoryId);
  formData.append('format', dto.format);
  formData.append('type', dto.type);
  formData.append('tags', JSON.stringify(dto.tags)); // array como string
  formData.append('restricted', String(dto.restricted));
  formData.append('file', dto.file);

  const response = await api.post<{ document: Resource }>(
    `${ENDPOINTS.RESOURCE}/upload?folder=${encodeURIComponent(dto.resourceTypeId)}`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' }, // axios se encarga del boundary
      onUploadProgress: ({ loaded, total }) => {
        if (total) onProgress?.(Math.round((loaded / total) * 100));
      },
    }
  );
  return response.data.document;
};

const getFileContent = async (id: string, preview = false): Promise<Blob> => {
  const response = await api.get<Blob>(`${ENDPOINTS.RESOURCE}/${id}/download`, {
    params: preview ? { preview: true } : undefined,
    responseType: 'blob',
  });
  return response.data;
};

export const downloadDocument = async (resource: Resource): Promise<void> => {
  const url = URL.createObjectURL(await getFileContent(resource.id));
  const link = document.createElement('a');
  link.href = url;
  link.download = resource.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

/** URL temporal para ver el archivo en el navegador. Quien la pide debe liberarla. */
export const getPreviewUrl = async (resource: Resource): Promise<string> => {
  const content = await getFileContent(resource.id, true);
  return URL.createObjectURL(new Blob([content], { type: resource.mimetype }));
};

// Category and resource type management can be geetted from the backend if needed in the future.
export const getResourceCategories = async (): Promise<ResourceCategory[]> => {
  const response = await api.get<{ categories: ResourceCategory[] }>(`${ENDPOINTS.RESOURCE}/categories`);
  return response.data.categories;
};

export const getResourceTypes = async (): Promise<ResourceType[]> => {
  const response = await api.get<{ types: ResourceType[] }>(`${ENDPOINTS.RESOURCE}/types`);
  return response.data.types;
};

// * COORDINATOR only: decide who can see a document
export const setResourceRestricted = async (id: string, restricted: boolean): Promise<Resource> => {
  const response = await api.patch<{ document: Resource }>(`${ENDPOINTS.RESOURCE}/${id}`, { restricted });
  return response.data.document;
};

export const deleteResource = async (id: string): Promise<void> => {
  await api.delete(`${ENDPOINTS.RESOURCE}/${id}`);
};