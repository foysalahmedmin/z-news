"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import RowActions from "@/components/partials/admin/RowActions";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import DataTable, { type TColumn } from "@/components/ui/DataTable";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteTemplate,
  fetchTemplates,
  type TTemplate,
} from "@/services/template.service";
import type { ErrorResponse } from "@/types/response.type";
import { formatDateEn } from "@/utils/formatDate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { Plus } from "lucide-react";
import Link from "next/link";
import { toast } from "react-toastify";

const ContentTemplatesView = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["templates"],
    queryFn: () => fetchTemplates({ limit: 100 }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteTemplate,
    onSuccess: () => {
      toast.success("Template deleted");
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(error.response?.data?.message || "Failed to delete template");
    },
  });

  const onDelete = async (template: TTemplate) => {
    const ok = await confirm({
      title: "Delete Template",
      message: `Delete “${template.name}”? Articles made from it stay as they are.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) deleteMutation.mutate(template._id);
  };

  const columns: TColumn<TTemplate>[] = [
    {
      name: "Name",
      field: "name",
      isSortable: true,
      isSearchable: true,
      cell: ({ row }) => (
        <>
          <p className="font-medium">{row.name}</p>
          {row.description && (
            <p className="text-muted-foreground line-clamp-2 max-w-md text-sm whitespace-normal">
              {row.description}
            </p>
          )}
        </>
      ),
    },
    {
      name: "Category",
      field: "category",
      cell: ({ row }) => row.category?.name || "–",
    },
    {
      name: "Status",
      field: "is_active",
      cell: ({ row }) => (
        <StatusBadge status={row.is_active ? "active" : "inactive"} />
      ),
    },
    {
      name: "Created",
      field: "created_at",
      isSortable: true,
      cell: ({ row }) => formatDateEn(row.created_at),
    },
    {
      name: "Actions",
      field: "_id",
      cell: ({ row }) => (
        <RowActions
          editUrl={`/admin/content-templates/edit/${row._id}`}
          onDelete={() => onDelete(row)}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        slot={
          <Link
            href="/admin/content-templates/add"
            className={buttonVariants()}
          >
            <Plus className="h-4 w-4" />
            Add Template
          </Link>
        }
      />
      <Card>
        <CardContent>
          <DataTable
            columns={columns}
            data={data?.data || []}
            status={isLoading ? "loading" : isError ? "error" : "success"}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ContentTemplatesView;
