import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getFiles, getFileSummary } from "@/services/resourceService";
import { Page } from "@/types/pagination";
import { Resource, ResourceFilters, ResourceSummary } from "@/types/resource";

export const useResource = (filters: ResourceFilters) => {
  return useQuery<Page<Resource>, Error>({
    queryKey: ["resources", "list", filters],
    queryFn: () => getFiles(filters),
    placeholderData: keepPreviousData,
  });
};

/** Cifras de los documentos que cumplen los filtros; sin ellos, de todos los que puede ver. */
export const useResourceSummary = (filters: Pick<ResourceFilters, "search" | "categoryId"> = {}) => {
  return useQuery<ResourceSummary, Error>({
    queryKey: ["resources", "summary", filters],
    queryFn: () => getFileSummary(filters),
    placeholderData: keepPreviousData,
  });
};
