"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { FormControl } from "@/components/ui/FormControl";
import useRole from "@/hooks/states/useRole";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteFile,
  fetchFiles,
  fetchSelfFiles,
} from "@/services/file.service";
import type { TFile } from "@/types/file.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";
import FilesDataTableSection from "./_components/FilesDataTableSection";
import FilesStatisticsSection from "./_components/FilesStatisticsSection";

const FilesPage = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const router = useRouter();
  // Authors and contributors have a library of their own.
  const { role, isEditorial } = useRole();
  const canChange = isEditorial || role === "author";

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-created_at");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const delete_mutation = useMutation({
    mutationFn: (_id: string) => deleteFile(_id),
    onSuccess: (data) => {
      toast.success("File moved to the recycle bin");
      queryClient.invalidateQueries({ queryKey: ["files"] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(error.response?.data?.message || "Failed to delete file");
      console.error("Delete File Error:", error);
    },
  });

  const onEdit = (file: TFile) => {
    router.push(`/admin/files/edit/${file._id}`);
  };

  const onDelete = async (file: TFile) => {
    const ok = await confirm({
      title: "Delete file",
      message: `“${file.name}” will be moved to the recycle bin.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) {
      delete_mutation.mutate(file._id);
    }
  };

  const onAdd = () => {
    router.push("/admin/files/add");
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: [
      "files",
      {
        sort,
        search,
        page,
        limit,
        file_type: typeFilter !== "all" ? typeFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
      },
    ],
    queryFn: () =>
      (isEditorial ? fetchFiles : fetchSelfFiles)({
        page,
        limit,
        sort: sort || "-created_at",
        ...(search && { search }),
        ...(typeFilter !== "all" && { file_type: typeFilter }),
        ...(statusFilter !== "all" && { status: statusFilter }),
      }),
    enabled: !!role,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        name="Files"
        slot={
          <Button onClick={onAdd}>
            <Plus className="size-4" /> Add file
          </Button>
        }
      />
      <FilesStatisticsSection meta={data?.meta} />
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
              <option value="pdf">PDF</option>
              <option value="doc">Documents</option>
              <option value="txt">Text</option>
              <option value="file">Other Files</option>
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
          <FilesDataTableSection
            data={data?.data || []}
            isLoading={isLoading}
            isError={isError}
            onEdit={canChange ? onEdit : undefined}
            onDelete={canChange ? onDelete : undefined}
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

export default FilesPage;
