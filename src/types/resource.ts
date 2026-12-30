import { BaseResource } from "./base";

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
