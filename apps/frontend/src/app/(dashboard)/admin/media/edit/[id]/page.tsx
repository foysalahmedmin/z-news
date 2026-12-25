"use client";

import DetailHeader from "@/components/partials/admin/DetailHeader";
import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import RecordMissing from "@/components/partials/admin/RecordMissing";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import { Card, CardContent } from "@/components/ui/Card";
import { fetchMediaItem } from "@/services/media.service";
import { formatFileSize } from "@/utils/formatFileSize";
import { useQuery } from "@tanstack/react-query";
import { FileText, Image, Music, Video } from "lucide-react";
import { useParams } from "next/navigation";
import MediaForm from "../../_components/MediaForm";

const ICONS = { image: Image, video: Video, audio: Music, document: FileText };

const MediaEditPage = () => {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading } = useQuery({
    queryKey: ["media", id],
    queryFn: () => fetchMediaItem(id),
  });
  const media = data?.data;

  if (isLoading) return <Loader />;

  if (!media) {
    return (
      <RecordMissing name="item" listUrl="/admin/media" listLabel="All media" />
    );
  }

  const Icon = ICONS[media.type] ?? FileText;
  const file = typeof media.file === "string" ? null : media.file;
  const picture =
    media.thumbnail_url || (media.type === "image" ? media.url : "");

  return (
    <div className="space-y-6">
      <PageHeader
        name="Edit media"
        breadcrumbs={[
          { index: 0, name: "Media", path: "/admin/media" },
          { index: 1, name: "Edit media" },
        ]}
      />
      <Card>
        <CardContent className="space-y-6">
          <DetailHeader
            media={
              picture ? (
                <img
                  src={picture}
                  alt=""
                  className="size-24 shrink-0 rounded-md object-cover"
                />
              ) : (
                <span className="bg-muted text-muted-foreground flex size-24 shrink-0 items-center justify-center rounded-md">
                  <Icon className="size-8" />
                </span>
              )
            }
            title={media.title}
            meta={[
              media.type,
              file?.name,
              file ? formatFileSize(file.size) : undefined,
              typeof media.uploaded_by !== "string" &&
                `Added by ${media.uploaded_by?.name}`,
            ]}
            badges={<StatusBadge status={media.status} />}
          />
          <MediaForm key={media._id} media={media} />
        </CardContent>
      </Card>
    </div>
  );
};

export default MediaEditPage;
