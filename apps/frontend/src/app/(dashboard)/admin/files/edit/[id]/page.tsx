"use client";

import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import RecordMissing from "@/components/partials/admin/RecordMissing";
import { Card, CardContent } from "@/components/ui/Card";
import { fetchFile } from "@/services/file.service";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import FileInfoSection from "../../[id]/_components/FileInfoSection";
import FileForm from "../../_components/FileForm";

const FilesEditPage = () => {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading } = useQuery({
    queryKey: ["file", id],
    queryFn: () => fetchFile(id),
  });
  const file = data?.data;

  if (isLoading) return <Loader />;

  if (!file) {
    return (
      <RecordMissing name="file" listUrl="/admin/files" listLabel="All files" />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        name="Edit file"
        breadcrumbs={[
          { index: 0, name: "Files", path: "/admin/files" },
          { index: 1, name: "Edit file" },
        ]}
      />
      <Card>
        <CardContent className="space-y-6">
          <FileInfoSection file={file} />
          <FileForm key={file._id} file={file} />
        </CardContent>
      </Card>
    </div>
  );
};

export default FilesEditPage;
