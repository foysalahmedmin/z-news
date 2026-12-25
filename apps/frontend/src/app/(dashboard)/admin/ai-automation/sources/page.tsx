"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import RowActions from "@/components/partials/admin/RowActions";
import Statistics from "@/components/partials/admin/Statistics";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import type { TColumn } from "@/components/ui/DataTable";
import DataTable from "@/components/ui/DataTable";
import { FormControl } from "@/components/ui/FormControl";
import { Switch } from "@/components/ui/Switch";
import useRole from "@/hooks/states/useRole";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteAiSource,
  fetchAiSources,
  updateAiSource,
} from "@/services/admin-ai-automation.service";
import type { TAiSource } from "@/types/admin-ai-automation.type";
import { formatDateEn } from "@/utils/formatDate";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "react-toastify";
import SourceHealth, { SOURCE_HEALTH } from "../_components/SourceHealth";
import { toastError } from "../_components/toastError";

const urlOf = (source: TAiSource) =>
  `/admin/ai-automation/sources/${source._id}`;

const AiSourcesPage = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const { isAdmin } = useRole();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("name");
  const [health, setHealth] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["ai-sources", { search, sort, health, page, limit }],
    queryFn: () =>
      fetchAiSources({
        page,
        limit,
        sort: sort || "name",
        ...(search && { search }),
        ...(health && { health_status: health }),
      }),
    placeholderData: keepPreviousData,
  });

  const onSettled = () =>
    queryClient.invalidateQueries({ queryKey: ["ai-sources"] });

  const { mutate: toggle, isPending } = useMutation({
    mutationFn: ({ _id, is_enabled }: TAiSource) =>
      updateAiSource(_id, { is_enabled: !is_enabled }),
    onSuccess: ({ data: source }) =>
      toast.success(
        source?.is_enabled
          ? `${source.name} is read from the next run on`
          : `${source?.name} is not read any more`,
      ),
    onError: toastError,
    onSettled,
  });

  const { mutate: remove } = useMutation({
    mutationFn: deleteAiSource,
    onSuccess: () => toast.success("Source moved to the recycle bin"),
    onError: toastError,
    onSettled,
  });

  const handleDelete = async (source: TAiSource) => {
    const ok = await confirm({
      title: "Delete source",
      message: `“${source.name}” will not be read any more and moves to the recycle bin. Its articles stay.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) remove(source._id);
  };

  const columns: TColumn<TAiSource>[] = [
    {
      name: "Name",
      field: "name",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => (
        <div className="min-w-0">
          <Link href={urlOf(row)} className="hover:text-accent font-medium">
            {row.name}
          </Link>
          <p className="text-muted-foreground text-xs">{row.host}</p>
        </div>
      ),
    },
    {
      name: "Health",
      field: "health",
      cell: ({ row }) => <SourceHealth status={row.health.status} />,
    },
    {
      name: "Last read",
      field: "updated_at",
      cell: ({ row }) => formatDateEn(row.health.last_success_at, true),
    },
    { name: "Priority", field: "priority", isSortable: true },
    {
      name: "In use",
      field: "is_enabled",
      cell: ({ row }) =>
        !isAdmin ? (
          row.is_enabled ? (
            "Yes"
          ) : (
            "No"
          )
        ) : row.is_enabled || row.terms_reviewed ? (
          <Switch
            aria-label={`In use: ${row.name}`}
            disabled={isPending}
            onChange={() => toggle(row)}
            checked={row.is_enabled}
          />
        ) : (
          <Link
            href={urlOf(row)}
            className="hover:text-accent underline underline-offset-4"
          >
            Review terms first
          </Link>
        ),
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => (
        <RowActions
          viewUrl={isAdmin ? undefined : urlOf(row)}
          editUrl={isAdmin ? urlOf(row) : undefined}
          onDelete={isAdmin ? () => handleDelete(row) : undefined}
        />
      ),
    },
  ];

  const { total = 0, statistics = {} } = (data?.meta ?? {}) as {
    total?: number;
    statistics?: { enabled?: number; in_trouble?: number };
  };

  return (
    <div className="space-y-6">
      <PageHeader
        name="Sources"
        slot={
          isAdmin && (
            <Link
              href="/admin/ai-automation/sources/add"
              className={buttonVariants()}
            >
              <Plus className="size-4" /> Add source
            </Link>
          )
        }
      />
      <Statistics
        items={[
          {
            title: "In use",
            value: statistics.enabled || 0,
            icon: "check-circle",
          },
          {
            title: "In trouble",
            value: statistics.in_trouble || 0,
            icon: "alert-triangle",
          },
        ]}
      />
      <Card>
        <CardContent>
          <DataTable
            status={isLoading ? "loading" : isError ? "error" : "success"}
            columns={columns}
            data={data?.data || []}
            slot={
              <FormControl
                as="select"
                aria-label="Health"
                className="md:w-40"
                value={health}
                onChange={(e) => {
                  setHealth(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Any health</option>
                {Object.entries(SOURCE_HEALTH).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </FormControl>
            }
            config={{
              isSearchProcessed: true,
              isSortProcessed: true,
              isPaginationProcessed: true,
            }}
            state={{
              total,
              page,
              setPage,
              limit,
              setLimit,
              search,
              setSearch,
              sort,
              setSort,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AiSourcesPage;
