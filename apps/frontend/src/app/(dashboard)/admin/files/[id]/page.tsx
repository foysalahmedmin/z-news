"use client";

import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import useAlert from "@/hooks/ui/useAlert";
import { deleteFile, fetchFile } from "@/services/file.service";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { Edit, Trash } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import FileInfoSection from "./_components/FileInfoSection";
import FileOverviewSection from "./_components/FileOverviewSection";

const FilesViewPage = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["file", id],
    queryFn: () => fetchFile(id || ""),
    enabled: !!id,
  });

  const delete_mutation = useMutation({
    mutationFn: (_id: string) => deleteFile(_id),
    onSuccess: (data) => {
      toast.success(data?.message || "File deleted successfully!");
      queryClient.invalidateQueries({ queryKey: ["files"] });
      router.push("/admin/files");
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(error.response?.data?.message || "Failed to delete file");
      console.error("Delete File Error:", error);
    },
  });

  const onDelete = async () => {
    if (!data?.data?._id) return;

    const ok = await confirm({
      title: "Delete File",
      message: "Are you sure you want to delete this file?",
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) {
      delete_mutation.mutate(data.data._id);
    }
  };

  const onEdit = () => {
    if (data?.data?._id) {
      router.push(`/admin/files/edit/${data.data._id}`);
    }
  };

  if (isLoading) return <Loader />;

  if (isError || !data?.data) {
    return (
      <div role="alert" className="space-y-4 py-16 text-center">
        <p className="text-muted-foreground">
          This file could not be opened. It may have been deleted.
        </p>
        <Button variant="outline" onClick={() => router.push("/admin/files")}>
          All files
        </Button>
      </div>
    );
  }

  const file = data.data;

  const breadcrumbs = [
    { index: 0, name: "Files", path: "/admin/files" },
    { index: 1, name: file.name || "File" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={breadcrumbs}
        name="File"
        slot={
          <>
            <Button variant="outline" onClick={onDelete} className="danger">
              <Trash className="size-4" />
              Delete
            </Button>
            <Button onClick={onEdit}>
              <Edit className="size-4" />
              Edit
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="space-y-6">
          <FileInfoSection file={file} />
          <FileOverviewSection file={file} />
          {file.metadata?.file_type === "image" && file.url && (
            <img
              src={file.url}
              alt={file.caption || file.name}
              className="bg-muted mx-auto max-h-[70dvh] rounded-md object-contain"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default FilesViewPage;
