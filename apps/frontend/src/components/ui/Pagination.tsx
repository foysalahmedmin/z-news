"use client";

import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import React, { useCallback, useId, useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";

type PaginationProps = {
  className?: string;
  total: number;
  limit: number;
  page: number;
  setLimit: (limit: number) => void;
  setPage: (page: number) => void;
  options?: number[];
  showInfo?: boolean;
};

const Pagination: React.FC<PaginationProps> = ({
  className,
  total,
  limit,
  page,
  setLimit,
  setPage,
  options: limitOptions = [5, 10, 20, 50],
  showInfo = true,
}) => {
  const limitId = useId();
  const totalPages = Math.ceil(total / limit);
  const startItem = Math.min((page - 1) * limit + 1, total);
  const endItem = Math.min(page * limit, total);

  const pages = useMemo(() => {
    if (totalPages <= 1) return [];

    const delta = 2;
    const range: number[] = [];
    const rangeWithDots: (number | string)[] = [];

    // Always include first page
    if (totalPages >= 1) {
      rangeWithDots.push(1);
    }

    // Calculate middle range
    const start = Math.max(2, page - delta);
    const end = Math.min(totalPages - 1, page + delta);

    // Add dots before middle range if needed
    if (start > 2) {
      rangeWithDots.push("...");
    }

    // Add middle range
    for (let i = start; i <= end; i++) {
      if (i !== 1 && i !== totalPages) {
        range.push(i);
      }
    }
    rangeWithDots.push(...range);

    // Add dots after middle range if needed
    if (end < totalPages - 1) {
      rangeWithDots.push("...");
    }

    // Always include last page if it's different from first
    if (totalPages > 1) {
      rangeWithDots.push(totalPages);
    }

    return rangeWithDots;
  }, [page, totalPages]);

  const handleLimitChange = useCallback(
    (newLimit: number) => {
      // Calculate what the new page should be to keep the user roughly in the same position
      const currentFirstItem = (page - 1) * limit + 1;
      const newPage = Math.max(1, Math.ceil(currentFirstItem / newLimit));

      setLimit(newLimit);
      setPage(newPage);
    },
    [page, limit, setLimit, setPage],
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      if (newPage >= 1 && newPage <= totalPages) {
        setPage(newPage);
      }
    },
    [totalPages, setPage],
  );

  if (total === 0) return null;

  const step = (to: number, label: string, icon: React.ReactNode) => (
    <Button
      onClick={() => handlePageChange(to)}
      disabled={to < 1 || to > totalPages}
      aria-label={label}
      variant="ghost"
      shape="icon"
      size="none"
      className="size-11 md:size-8"
    >
      {icon}
    </Button>
  );

  return (
    <nav
      aria-label="Pages"
      className={cn(
        "text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-sm max-md:justify-between",
        className,
      )}
    >
      {showInfo && (
        <p>
          {startItem}–{endItem} of {total}
        </p>
      )}

      <div className="flex items-center gap-2">
        <label htmlFor={limitId}>Rows</label>
        <FormControl
          as="select"
          className="w-20 md:h-8"
          id={limitId}
          value={limit}
          onChange={(e) => handleLimitChange(Number(e.target.value))}
        >
          {limitOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </FormControl>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1 max-md:w-full max-md:justify-between md:ms-auto">
          {step(
            page - 1,
            "Previous page",
            <ChevronLeft className="size-5 rtl:rotate-180" />,
          )}

          {/* Phones: a row of numbers would not leave room for a thumb. */}
          <span className="md:hidden">
            Page {page} of {totalPages}
          </span>

          <div className="flex items-center gap-1 max-md:hidden">
            {pages.map((p, index) =>
              p === "..." ? (
                <span key={`page-${index}`} className="w-8 text-center">
                  …
                </span>
              ) : (
                <Button
                  key={`page-${index}`}
                  onClick={() => handlePageChange(p as number)}
                  aria-label={`Page ${p}`}
                  aria-current={p === page ? "page" : undefined}
                  shape="icon"
                  variant={p === page ? "default" : "ghost"}
                  size="sm"
                >
                  {p}
                </Button>
              ),
            )}
          </div>

          {step(
            page + 1,
            "Next page",
            <ChevronRight className="size-5 rtl:rotate-180" />,
          )}
        </div>
      )}
    </nav>
  );
};

export { Pagination };
