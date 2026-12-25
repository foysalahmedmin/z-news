"use client";

import FilterTabs from "@/components/partials/admin/FilterTabs";
import PageHeader from "@/components/partials/admin/PageHeader";
import RowActions from "@/components/partials/admin/RowActions";
import { Card, CardContent } from "@/components/ui/Card";
import type { TColumn } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import { fetchAiRuns } from "@/services/admin-ai-automation.service";
import type { TAiRun } from "@/types/admin-ai-automation.type";
import { formatDateEn } from "@/utils/formatDate";
import { formatDuration } from "@/utils/formatDuration";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import RunStatus, { isRunOpen, RUN_STATUSES } from "../_components/RunStatus";

const FILTERS = [
  ["", "All"],
  ...(["running", "completed", "partial", "failed", "missed"] as const).map(
    (status) => [status, RUN_STATUSES[status]] as const,
  ),
] as const;

type TFilter = (typeof FILTERS)[number][0];

const urlOf = (run: TAiRun) => `/admin/ai-automation/runs/${run._id}`;

const COLUMNS: TColumn<TAiRun>[] = [
  {
    name: "Time",
    field: "scheduled_at",
    isSortable: true,
    cell: ({ row }) => (
      <Link href={urlOf(row)} className="hover:text-accent font-medium">
        {formatDateEn(row.scheduled_at, true)}
      </Link>
    ),
  },
  {
    name: "Status",
    field: "status",
    cell: ({ row }) => <RunStatus status={row.status} />,
  },
  {
    name: "Started by",
    field: "trigger",
    cell: ({ row }) =>
      row.trigger === "schedule"
        ? "Schedule"
        : row.triggered_by?.name || "Deleted user",
  },
  {
    name: "New articles",
    field: "sources",
    cell: ({ row }) => row.sources.reduce((sum, { added }) => sum + added, 0),
  },
  {
    name: "Took",
    field: "finished_at",
    cell: ({ row }) =>
      row.started_at && row.finished_at
        ? formatDuration(+new Date(row.finished_at) - +new Date(row.started_at))
        : "–",
  },
  {
    name: "Actions",
    field: "_id",
    cell: ({ row }) => <RowActions viewUrl={urlOf(row)} />,
  },
];

const AiRunsPage = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sort, setSort] = useState("-scheduled_at");
  const [status, setStatus] = useState<TFilter>("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["ai-runs", { status, sort, page, limit }],
    queryFn: () =>
      fetchAiRuns({
        page,
        limit,
        sort: sort || "-scheduled_at",
        ...(status && { status }),
      }),
    placeholderData: keepPreviousData,
    refetchInterval: ({ state }) =>
      state.data?.data?.some((run) => isRunOpen(run.status)) ? 5000 : 30000,
  });

  return (
    <div className="space-y-6">
      <PageHeader name="Runs" />
      <Card>
        <CardContent className="space-y-4">
          <FilterTabs
            label="Runs to show"
            options={FILTERS}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
          <DataTable
            status={isLoading ? "loading" : isError ? "error" : "success"}
            columns={COLUMNS}
            data={data?.data || []}
            config={{
              isViewSearch: false,
              isSortProcessed: true,
              isPaginationProcessed: true,
            }}
            state={{
              total: data?.meta?.total || 0,
              page,
              setPage,
              limit,
              setLimit,
              sort,
              setSort,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AiRunsPage;
