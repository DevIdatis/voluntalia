import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { getVisiblePages } from "@/lib/pages";
import { PageInfo } from "@/types/pagination";

interface PageControlsProps {
  pagination: PageInfo | undefined;
  onPageChange: (page: number) => void;
}

/** Botones para cambiar de página. Con una sola página no muestra nada. */
export const PageControls: React.FC<PageControlsProps> = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page: current, totalPages } = pagination;

  const goTo = (page: number) => (event: React.MouseEvent) => {
    event.preventDefault();
    if (page >= 1 && page <= totalPages && page !== current) onPageChange(page);
  };
  const disabled = { "aria-disabled": true, className: "pointer-events-none opacity-50" };

  return (
    <Pagination className="mt-8">
      <PaginationContent className="flex-wrap justify-center">
        <PaginationItem>
          <PaginationPrevious href="#" onClick={goTo(current - 1)} {...(current === 1 && disabled)} />
        </PaginationItem>
        {getVisiblePages(current, totalPages).map((page, index) => (
          <PaginationItem key={page ?? `gap-${index}`}>
            {page === null ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink href="#" isActive={page === current} onClick={goTo(page)}>
                {page}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext href="#" onClick={goTo(current + 1)} {...(current === totalPages && disabled)} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
};
