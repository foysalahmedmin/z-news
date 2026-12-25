"use client";

import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import Loader from "../Loader";

type ListCardProps<T> = {
  /** Filters and buttons above the list. */
  header?: ReactNode;
  items?: T[];
  renderItem: (item: T) => ReactNode;
  isLoading: boolean;
  isError: boolean;
  empty: string;
  /** Left out when the whole list is on one page. */
  paging?: {
    total: number;
    page: number;
    limit: number;
    setPage: (page: number) => void;
    setLimit: (limit: number) => void;
  };
};

/** A paged list of records that read as text rather than as table rows. */
const ListCard = <T,>({
  header,
  items = [],
  renderItem,
  isLoading,
  isError,
  empty,
  paging,
}: ListCardProps<T>) => {
  const topRef = useRef<HTMLDivElement>(null);

  // The last record of the last page was removed: go to the page before it.
  const isPastEnd =
    !!paging && !isLoading && paging.page > 1 && !isError && !items.length;
  useEffect(() => {
    if (isPastEnd) {
      paging.setPage(Math.max(1, Math.ceil(paging.total / paging.limit)));
    }
  }, [isPastEnd, paging]);

  return (
    <Card>
      <CardContent className="space-y-4">
        <div ref={topRef} className="scroll-mt-20 space-y-3">
          {header}
        </div>

        {isLoading ? (
          <Loader />
        ) : isError ? (
          <div role="alert" className="space-y-4 border-t py-10 text-center">
            <p className="text-muted-foreground text-sm">
              This list could not be loaded.
            </p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <p className="text-muted-foreground border-t py-10 text-center text-sm">
            {empty}
          </p>
        ) : (
          <ul className="divide-y border-y">{items.map(renderItem)}</ul>
        )}

        {paging && !isLoading && !isError && (
          <Pagination
            {...paging}
            setPage={(page) => {
              paging.setPage(page);
              topRef.current?.scrollIntoView({ block: "start" });
            }}
          />
        )}
      </CardContent>
    </Card>
  );
};

type ListRowProps = {
  children: ReactNode;
  actions?: ReactNode;
  /** Keep the actions beside the text on phones too: for a single icon. */
  isInline?: boolean;
};

/** Text first; the actions stand beside it, or below it on phones. */
export const ListRow: React.FC<ListRowProps> = ({
  children,
  actions,
  isInline,
}) => (
  <li
    className={cn(
      "flex gap-3 py-4 md:flex-row md:items-start md:justify-between md:gap-6",
      isInline ? "items-start justify-between" : "flex-col",
    )}
  >
    <div className="min-w-0 space-y-1.5 text-sm">{children}</div>
    <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
  </li>
);

export default ListCard;
