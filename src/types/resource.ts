import { BaseResource } from "./base";
import { PageParams } from "./pagination";

export interface Resource {
  id: string;
  filename: string;
  description: string;
  type: string;
  format: string;
  userId: string;
  size?: number;
  downloads: number;
  createdAt: string;
  tags: string | null; // array JSON
  mimetype: string;
  resourceTypeId?: string;
  categoryId?: string;
  /** Solo lo ven coordinadores y LEGAL. */
  restricted: boolean;
}

export interface ResourceFilters extends PageParams {
  search?: string;
  categoryId?: string;
  resourceTypeId?: string;
  restricted?: boolean;
}

export interface ResourceSummary {
  total: number;
  restricted: number;
  downloads: number;
  byType: { resourceTypeId: string | null; total: number }[];
}

export type ResourceCategory = BaseResource;
export type ResourceType = BaseResource;

export interface CreateResourceWithFileDTO {
  file: File;
  title: string;
  description: string;
  resourceTypeId: string;
  categoryId: string;
  format: string;
  type: string;
  tags: string[];
  restricted: boolean;
}
