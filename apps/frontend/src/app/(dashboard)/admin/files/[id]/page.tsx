"use client";

import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import RecordMissing from "@/components/partials/admin/RecordMissing";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import useRole from "@/hooks/states/useRole";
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
    onSuccess: () => {
      toast.success("File moved to the recycle bin");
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
      title: "Delete file",
      message: `“${data.data.name}” will be moved to the recycle bin.`,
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

  const { role, userId, isEditorial } = useRole();

  if (isLoading) return <Loader />;

  if (isError || !data?.data) {
    return (
      <RecordMissing name="file" listUrl="/admin/files" listLabel="All files" />
    );
  }

  const file = data.data;
  const canChange =
    isEditorial || (role === "author" && file.author?._id === userId);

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
          canChange && (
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
          )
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
