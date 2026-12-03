import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { PaginationProps } from "@/components/ui/types/pagination.types";

export function Pagination({
  label,
  page,
  pageSize,
  totalItems,
  disabled,
  onPageChange,
}: PaginationProps) {
  const count = Number.isSafeInteger(totalItems) ? Math.max(0, totalItems) : 0;
  const size = Number.isSafeInteger(pageSize) ? Math.max(1, pageSize) : 1;
  const lastPage = Math.ceil(count / size);
  const requestedPage = Number.isSafeInteger(page) ? page : 1;
  const currentPage = Math.max(1, Math.min(requestedPage, lastPage));
  const firstItem = (currentPage - 1) * size + 1;
  const lastItem = Math.min(currentPage * size, count);

  return (
    <nav
      aria-label={label ?? "Pagination"}
      className="flex min-w-0 flex-wrap items-center justify-between gap-3"
    >
      <div className="min-w-0 space-y-1 text-sm wrap-anywhere text-muted">
        <p>
          {count > 0
            ? `Showing ${firstItem}–${lastItem} of ${count}`
            : "No items"}
        </p>
        {count > 0 && (
          <p>
            Page {currentPage} of {lastPage}
          </p>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          className="enabled:bg-surface-secondary enabled:hover:bg-divider/60"
          disabled={disabled || currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft aria-hidden="true" className="size-4 shrink-0" />
          Previous
        </Button>
        <Button
          variant="secondary"
          className="enabled:bg-surface-secondary enabled:hover:bg-divider/60"
          disabled={disabled || currentPage >= lastPage}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next
          <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
        </Button>
      </div>
    </nav>
  );
}
