"use client";

import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import RecordMissing from "@/components/partials/admin/RecordMissing";
import TemplateForm from "@/components/partials/admin/TemplateForm";
import { Card, CardContent } from "@/components/ui/Card";
import { fetchTemplate } from "@/services/template.service";
import { templateToHtml } from "@/utils/templateHtml";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";

export default function ContentTemplateEditPage() {
  const { id } = useParams<{ id: string }>();

  const { data: template, isLoading } = useQuery({
    queryKey: ["template", id],
    queryFn: async () => {
      const { data } = await fetchTemplate(id);
      return data && { ...data, html: await templateToHtml(data.structure) };
    },
  });

  if (isLoading) return <Loader />;

  if (!template) {
    return (
      <RecordMissing
        name="template"
        listUrl="/admin/content-templates"
        listLabel="All templates"
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        name="Edit template"
        breadcrumbs={[
          {
            index: 0,
            name: "Article Templates",
            path: "/admin/content-templates",
          },
          { index: 1, name: "Edit template" },
        ]}
      />
      <Card>
        <CardContent>
          <TemplateForm key={template._id} template={template} />
        </CardContent>
      </Card>
    </div>
  );
}
