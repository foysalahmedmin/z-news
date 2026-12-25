"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { FormControl } from "@/components/ui/FormControl";
import useRole from "@/hooks/states/useRole";
import useAlert from "@/hooks/ui/useAlert";
import { deleteMedia, fetchMedia } from "@/services/media.service";
import type { TMedia } from "@/types/media.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";
import MediaDataTableSection from "./_components/MediaDataTableSection";

const MediaPage = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const router = useRouter();
  const { role, isAdmin, isEditorial } = useRole();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-created_at");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const delete_mutation = useMutation({
    mutationFn: (_id: string) => deleteMedia(_id),
    onSuccess: (data) => {
      toast.success("Media deleted");
      queryClient.invalidateQueries({ queryKey: ["media"] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(error.response?.data?.message || "Failed to delete media");
      console.error("Delete Media Error:", error);
    },
  });

  const onEdit = (media: TMedia) => {
    router.push(`/admin/media/edit/${media._id}`);
  };

  const onDelete = async (media: TMedia) => {
    const ok = await confirm({
      title: "Delete media",
      message: `“${media.title}” will be deleted. This cannot be undone.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) {
      delete_mutation.mutate(media._id);
    }
  };

  const onAdd = () => {
    router.push("/admin/media/add");
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: [
      "media",
      {
        sort,
        search,
        page,
        limit,
        type: typeFilter !== "all" ? typeFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
      },
    ],
    queryFn: () =>
      fetchMedia({
        page,
        limit,
        sort: sort || "-created_at",
        ...(search && { search }),
        ...(typeFilter !== "all" && { type: typeFilter }),
        ...(statusFilter !== "all" && { status: statusFilter }),
      }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        name="Media"
        slot={
          (isEditorial || role === "author") && (
            <Button onClick={onAdd}>
              <Plus className="size-4" /> Add media
            </Button>
          )
        }
      />
      <Card>
        <CardContent>
          <div className="mb-4 grid grid-cols-2 gap-2 md:max-w-md">
            <FormControl
              as="select"
              aria-label="Type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All types</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
              <option value="audio">Audio</option>
              <option value="document">Documents</option>
            </FormControl>
            <FormControl
              as="select"
              aria-label="Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
            </FormControl>
          </div>
          <MediaDataTableSection
            data={data?.data || []}
            isLoading={isLoading}
            isError={isError}
            onEdit={isEditorial ? onEdit : undefined}
            onDelete={isAdmin ? onDelete : undefined}
            state={{
              total: data?.meta?.total || 0,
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

export default MediaPage;
