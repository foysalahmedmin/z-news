"use client";

import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TColumn, TState } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import Icon, { ICON_NAMES } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import type { TBadge, TBadgeCriteria } from "@/types/admin-badge.type";

const CRITERIA_TYPE_LABELS: Record<TBadgeCriteria["type"], string> = {
  articles_read: "articles read",
  comments_posted: "comments posted",
  reading_streak: "day reading streak",
  reputation_score: "reputation points",
  years_member: "years membership",
  custom: "custom",
};

// Human-readable criteria summary, e.g. "10 articles read" or "7-day
// reading streak". `custom` criteria have no fixed unit, so fall back to
// the badge's own free-text `criteria.description`.
const formatCriteria = (criteria: TBadgeCriteria): string => {
  if (criteria.type === "custom") {
    return criteria.description || "Custom criteria";
  }
  if (criteria.type === "reading_streak") {
    return `${criteria.threshold}-day reading streak`;
  }
  return `${criteria.threshold} ${CRITERIA_TYPE_LABELS[criteria.type]}`;
};

type BadgesDataTableSectionProps = {
  data?: TBadge[];
  isLoading: boolean;
  isError: boolean;
  onEdit: (row: TBadge) => void;
  onDelete: (row: TBadge) => void;
  onToggleActive: (row: TBadge) => void;
  state: TState;
};

const BadgesDataTableSection: React.FC<BadgesDataTableSectionProps> = ({
  data = [],
  isLoading,
  isError,
  onEdit,
  onDelete,
  onToggleActive,
  state,
}) => {
  const columns: TColumn<TBadge>[] = [
    {
      name: "Name",
      field: "name",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md text-lg"
          >
            {/* An emoji, or the name of an icon. */}
            {/^[a-z0-9-]+$/i.test(row.icon) ? (
              <Icon
                name={ICON_NAMES.includes(row.icon) ? row.icon : "award"}
                className="size-5"
              />
            ) : (
              row.icon
            )}
          </span>
          <p className="font-medium">{row.name}</p>
        </div>
      ),
    },
    {
      name: "Category",
      field: "category",
      isSortable: true,
      cell: ({ row }) => <StatusBadge status={row.category} />,
    },
    {
      name: "Rarity",
      field: "rarity",
      isSortable: true,
      cell: ({ row }) => <span className="capitalize">{row.rarity}</span>,
    },
    { name: "Points", field: "points", isSortable: true },
    {
      name: "Earned by",
      field: "criteria",
      cell: ({ row }) => formatCriteria(row.criteria),
    },
    {
      name: "Active",
      field: "is_active",
      isSortable: true,
      cell: ({ row }) => (
        <Switch
          aria-label={`Active: ${row.name}`}
          disabled={isLoading}
          onChange={() => onToggleActive(row)}
          checked={!!row.is_active}
        />
      ),
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => (
        <RowActions onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} />
      ),
    },
  ];

  return (
    <DataTable
      status={isLoading ? "loading" : isError ? "error" : "success"}
      columns={columns}
      data={data}
      state={state}
    />
  );
};

export default BadgesDataTableSection;
