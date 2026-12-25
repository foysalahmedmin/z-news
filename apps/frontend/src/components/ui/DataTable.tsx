"use client";

import { useQueryState } from "@/hooks/ui/useQueryState";
import { cn } from "@/lib/utils";
import debounce from "@/utils/debounce";
import { ChevronDown, ChevronsUpDown, ChevronUp } from "lucide-react";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { Button } from "./Button";
import { Dropdown, DropdownContent, DropdownTrigger } from "./Dropdown";
import { FormControl } from "./FormControl";
import { Pagination } from "./Pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./Table";

// Types
export type TColumn<T, K extends keyof T = keyof T> = {
  name: string;
  field: K;
  isSortable?: boolean;
  isSearchable?: boolean;
  /** The fields a search in this column looks at, when it shows several. */
  searchFields?: (keyof T)[];
  head?: (info: {
    head: TColumn<T, K>;
  }) => React.ReactNode | string | number | null | undefined;
  cell?: (info: {
    cell: T[K];
    row: T;
    index: number;
  }) => React.ReactNode | string | number | null | undefined;
  width?: string;
  minWidth?: string;
  maxWidth?: string;
  align?: "start" | "center" | "end";
  style?: React.CSSProperties;
  className?: string;
  /** `false` leaves the column out of the cards on phones. */
  onPhone?: boolean;
};

export type TState = {
  search?: string;
  sort?: string;
  page?: number;
  limit?: number;
  total?: number;
  setSearch?: (search: string) => void;
  setSort?: (sort: string) => void;
  setPage?: (page: number) => void;
  setLimit?: (limit: number) => void;
};

export type TConfig = {
  isSearchProcessed?: boolean;
  isSortProcessed?: boolean;
  isPaginationProcessed?: boolean;
  isViewSearch?: boolean;
  isViewSort?: boolean;
  isViewPagination?: boolean;
};

export type TDataTableProps<T> = {
  title?: string;
  slot?: React.ReactNode | string | number | null | undefined;
  status?: "loading" | "error" | "success" | string;
  columns: TColumn<T>[];
  data: T[];
  config?: TConfig;
  state?: TState;
};

type CellContentProps<T, K extends keyof T = keyof T> = {
  index: number;
  row: T;
  cell: T[K];
  formatter?: (info: {
    index: number;
    row: T;
    cell: T[K];
  }) => React.ReactNode | string | number | null | undefined;
};

type SkeletonTableRowsProps = {
  rows: number;
  cells: number;
};

const useColumns = <T extends Record<string, unknown>>(
  initialColumns: TColumn<T>[],
) => {
  const [selected, setSelected] = useState<string[]>(
    initialColumns?.map((c) => c?.name.toString()) || [],
  );

  const toggler = (column: TColumn<T>) => {
    setSelected((prev) =>
      prev.includes(column.name.toString())
        ? prev.filter((c) => c !== column.name.toString())
        : [...prev, column.name.toString()],
    );
  };

  const processedColumns = useMemo(() => {
    if (!(selected?.length > 0)) {
      return [];
    }
    return initialColumns?.filter((column) =>
      selected.includes(column.name.toString()),
    );
  }, [initialColumns, selected]);

  return { columns: processedColumns, selected, setSelected, toggler };
};

const useSearching = <T extends Record<string, unknown>>(
  data: T[],
  columns: TColumn<T>[],
  search?: string,
  isSearchProcessed: boolean = false,
) => {
  const filteredData = useMemo(() => {
    if (isSearchProcessed) {
      return data;
    }

    if (!search || search.trim() === "") {
      return data;
    }

    const fields = columns
      .filter((column) => column.isSearchable)
      .flatMap((column) => column.searchFields ?? [column.field]);
    const searchLower = search.toLowerCase();

    return data.filter((item) =>
      fields.some((field) => {
        const value = item[field];
        return (
          (typeof value === "string" || typeof value === "number") &&
          String(value).toLowerCase().includes(searchLower)
        );
      }),
    );
  }, [data, columns, search, isSearchProcessed]);

  return filteredData;
};

const usePagination = <T extends Record<string, unknown>>(
  data: T[],
  page: number,
  limit: number,
  isPaginationProcessed: boolean = false,
) => {
  const paginatedData = useMemo(() => {
    if (isPaginationProcessed) {
      return data;
    }

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const slicedData = data.slice(startIndex, endIndex);

    return slicedData;
  }, [data, page, limit, isPaginationProcessed]);

  return paginatedData;
};

const useSorting = <T extends Record<string, unknown>>(
  data: T[],
  sort?: string,
  isSortProcessed: boolean = false,
): T[] => {
  const sortedData = useMemo(() => {
    if (isSortProcessed) {
      return data;
    }

    if (!sort || sort === "") {
      return data;
    }

    // Handle client-side sorting
    const sortField = sort.startsWith("-") ? sort.slice(1) : sort;
    const isDescending = sort.startsWith("-");

    return [...data].sort((a, b) => {
      const aValue = a[sortField as keyof T];
      const bValue = b[sortField as keyof T];

      if (aValue === bValue) return 0;

      let comparison = 0;

      // Handle different data types
      if (aValue == null && bValue == null) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;

      if (typeof aValue === "number" && typeof bValue === "number") {
        comparison = aValue - bValue;
      } else if (typeof aValue === "string" && typeof bValue === "string") {
        comparison = aValue.localeCompare(bValue);
      } else if (aValue instanceof Date && bValue instanceof Date) {
        comparison = aValue.getTime() - bValue.getTime();
      } else {
        comparison = String(aValue).localeCompare(String(bValue));
      }

      return isDescending ? -comparison : comparison;
    });
  }, [data, sort, isSortProcessed]);

  return sortedData;
};

const getSortIcon = (field: string, sort?: string) => {
  if (sort === field) {
    return <ChevronUp className="h-4 w-4" />;
  } else if (sort === `-${field}`) {
    return <ChevronDown className="h-4 w-4" />;
  }
  return <ChevronsUpDown className="h-4 w-4" />;
};

// Below `md` a row becomes a small card: the first searchable column on top,
// the other columns as "label, value" pairs, the actions last.
const ROW =
  "max-md:grid max-md:grid-cols-2 max-md:gap-x-4 max-md:gap-y-3 max-md:py-4";
const CELL =
  "max-md:min-w-0 max-md:p-0 max-md:break-words max-md:whitespace-normal";

const SkeletonTableRows = ({ rows, cells }: SkeletonTableRowsProps) =>
  Array.from({ length: rows }, (_, rowIndex) => (
    <TableRow key={rowIndex} className={ROW}>
      {Array.from({ length: cells || 1 }, (_, cellIndex) => (
        <TableCell
          key={cellIndex}
          className={cn(
            CELL,
            cellIndex === 0 && "max-md:col-span-2",
            cellIndex > 2 && "max-md:hidden",
          )}
        >
          <div className="bg-muted h-4 w-full animate-pulse rounded" />
        </TableCell>
      ))}
    </TableRow>
  ));

// Cell Content Component
export const CellContent = <T extends Record<string, unknown>>({
  index,
  row,
  cell,
  formatter,
}: CellContentProps<T>) => {
  const renderValue = (val: unknown): React.ReactNode => {
    if (React.isValidElement(val)) return val;

    if (val === null || val === undefined || val === "") return "–";

    if (
      typeof val === "string" ||
      typeof val === "number" ||
      typeof val === "boolean"
    ) {
      return String(val);
    }

    if (Array.isArray(val)) {
      if (
        val.every(
          (item) => typeof item === "string" || typeof item === "number",
        )
      ) {
        return (val as (string | number)[]).join(", ");
      }
      return JSON.stringify(val);
    }

    if (typeof val === "object") {
      return JSON.stringify(val);
    }

    return String(val);
  };

  if (formatter) {
    return <>{formatter({ cell: cell, row, index: index })}</>;
  }

  return <>{renderValue(cell)}</>;
};

// DataTable Component
const DataTable = <T extends Record<string, unknown>>({
  title,
  slot,
  columns,
  data,
  config,
  state,
  status,
}: TDataTableProps<T>) => {
  const topRef = useRef<HTMLDivElement>(null);
  const {
    isSearchProcessed = false,
    isSortProcessed = false,
    isPaginationProcessed = false,
    isViewSearch = true,
    isViewSort = true,
    isViewPagination = true,
  } = config || {};

  const {
    search,
    sort,
    page,
    limit,
    onSearchChange,
    onSortChange,
    onPageChange,
    onLimitChange,
  } = useQueryState({
    search: state?.search,
    sort: state?.sort,
    page: state?.page,
    limit: state?.limit,
    onSearchChange: state?.setSearch,
    onSortChange: state?.setSort,
    onPageChange: state?.setPage,
    onLimitChange: state?.setLimit,
  });

  // Calculate pagination values
  const currentSearch = search || "";
  const currentSort = sort || "";
  const currentPage = page || 1;
  const currentLimit = limit || 10;

  //  Apply searching
  const searchedData = useSearching(
    data,
    columns,
    currentSearch,
    isSearchProcessed,
  );

  // Apply sorting
  const sortedData = useSorting(searchedData, currentSort, isSortProcessed);

  // Determine total count based on processing type
  const totalCount = useMemo(() => {
    if (isPaginationProcessed && typeof state?.total === "number") {
      return state?.total;
    } else {
      return sortedData.length;
    }
  }, [isPaginationProcessed, state?.total, sortedData.length]);

  // Apply pagination
  const paginatedData = usePagination(
    sortedData,
    currentPage,
    currentLimit,
    isPaginationProcessed,
  );

  const getFieldValue = useCallback((row: T, field: keyof T): T[keyof T] => {
    return row?.[field];
  }, []);

  // Sort handler
  const handleSortClick = useCallback(
    (field: string) => {
      let newSort: string;

      if (currentSort === field) {
        newSort = `-${field}`;
      } else if (currentSort === `-${field}`) {
        newSort = "";
      } else {
        newSort = field;
      }
      onSortChange(newSort);
    },
    [currentSort, onSortChange],
  );

  // Search handler
  const handleSearchChange = debounce((value: string) => {
    onSearchChange(value);
    onPageChange(1);
  }, 500);

  // Page handler
  const handlePageChange = useCallback(
    (page: number) => {
      onPageChange(page);
      topRef.current?.scrollIntoView({ block: "start" });
    },
    [onPageChange],
  );

  // Limit handler
  const handleLimitChange = useCallback(
    (limit: number) => {
      onLimitChange(limit);
    },
    [onLimitChange],
  );

  const { columns: processedColumns, selected, toggler } = useColumns(columns);
  const sortable = isViewSort ? columns.filter((c) => c.isSortable) : [];
  const mainField = (columns.find((c) => c.isSearchable) ?? columns[0])?.name;
  const isActionsBeside =
    processedColumns.filter(
      ({ name, onPhone = true }) =>
        onPhone && name !== mainField && name !== "Actions",
    ).length %
      2 ===
    1;

  return (
    <div ref={topRef} className="w-full scroll-mt-20 space-y-4">
      {title && <h2 className="text-xl font-semibold">{title}</h2>}

      <div className="flex w-full flex-wrap items-center gap-2 md:gap-4">
        {isViewSearch && (
          <FormControl
            className="w-auto min-w-0 flex-1"
            as="input"
            type="search"
            aria-label="Search"
            onChange={(e) => handleSearchChange(e.target.value)}
            defaultValue={currentSearch}
            placeholder="Search"
          />
        )}

        {sortable.length > 0 && (
          <FormControl
            as="select"
            aria-label="Sort by"
            className="w-36 md:hidden"
            value={currentSort}
            onChange={(e) => onSortChange(e.target.value)}
          >
            <option value="">Sort</option>
            {sortable.map((column) => (
              <React.Fragment key={column.name}>
                <option value={column.field as string}>{column.name} ↑</option>
                <option value={`-${column.field as string}`}>
                  {column.name} ↓
                </option>
              </React.Fragment>
            ))}
          </FormControl>
        )}

        <Dropdown className="max-md:hidden">
          <DropdownTrigger variant="outline" className="border-border">
            Columns
          </DropdownTrigger>
          <DropdownContent className="right-0 left-auto min-w-44">
            {columns?.map((column) => (
              <label
                key={column.name}
                className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm"
              >
                <input
                  className="accent-accent size-4 cursor-pointer"
                  type="checkbox"
                  checked={selected.includes(column.name)}
                  onChange={() => toggler(column)}
                />
                {column.name}
              </label>
            ))}
          </DropdownContent>
        </Dropdown>

        {slot && <div className="max-md:w-full">{slot}</div>}
      </div>

      <div className="border-t md:rounded-md md:border md:px-4">
        {/* The roles keep it a table for screen readers when rows are cards. */}
        <Table role="table">
          <TableHeader className="max-md:hidden">
            <TableRow>
              {processedColumns?.map((head, index) => (
                <TableHead
                  key={`header-${head.field as string}-${index}`}
                  className={cn(head.name === "Actions" && "text-end")}
                  style={head.style}
                  aria-sort={
                    currentSort === head.field
                      ? "ascending"
                      : currentSort === `-${head.field as string}`
                        ? "descending"
                        : undefined
                  }
                >
                  {head.isSortable && isViewSort ? (
                    <button
                      className="flex h-10 cursor-pointer items-center gap-2"
                      onClick={() => handleSortClick(head.field as string)}
                      type="button"
                      disabled={status === "loading"}
                    >
                      {head.head ? head.head({ head: head }) : head.name}
                      {getSortIcon(head.field as string, currentSort)}
                    </button>
                  ) : (
                    <>{head.head ? head.head({ head: head }) : head.name}</>
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody role="rowgroup">
            {status === "loading" ? (
              <SkeletonTableRows
                rows={currentLimit}
                cells={processedColumns?.length || 1}
              />
            ) : status === "error" || paginatedData.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={processedColumns.length}
                  className="text-muted-foreground py-10 text-center whitespace-normal"
                >
                  {status === "error" ? (
                    <div role="alert" className="space-y-4">
                      <p>This list could not be loaded.</p>
                      <Button
                        variant="outline"
                        onClick={() => window.location.reload()}
                      >
                        Try again
                      </Button>
                    </div>
                  ) : currentSearch ? (
                    `Nothing found for “${currentSearch}”.`
                  ) : (
                    "Nothing here yet."
                  )}
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((row, rowIndex) => (
                <TableRow
                  key={`row-${rowIndex}`}
                  role="row"
                  className={cn(ROW, "max-md:hover:bg-transparent")}
                >
                  {processedColumns.map((head, cellIndex) => {
                    const isMain = head.name === mainField;
                    const isActions = head.name === "Actions";

                    return (
                      <TableCell
                        key={`cell-${rowIndex}-${cellIndex}`}
                        role="cell"
                        className={cn(
                          CELL,
                          isMain && "max-md:order-first max-md:col-span-2",
                          isActions && "max-md:order-last max-md:self-end",
                          isActions && !isActionsBeside && "max-md:col-span-2",
                          head.onPhone === false && "max-md:hidden",
                        )}
                      >
                        {!isMain && !isActions && (
                          <span className="text-muted-foreground mb-1 block text-xs md:hidden">
                            {head.name}
                          </span>
                        )}
                        <CellContent
                          index={rowIndex}
                          row={row}
                          cell={getFieldValue(row, head.field)}
                          formatter={head.cell}
                        />
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {isViewPagination && totalCount > 0 && (
        <Pagination
          total={totalCount}
          limit={currentLimit}
          page={currentPage}
          setLimit={handleLimitChange}
          setPage={handlePageChange}
        />
      )}
    </div>
  );
};

export default DataTable;
