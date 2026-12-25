"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import SourceForm from "../_components/SourceForm";

const AiSourceAddPage = () => (
  <div className="space-y-6">
    <PageHeader
      breadcrumbs={[
        { index: 0, name: "Sources", path: "/admin/ai-automation/sources" },
        { index: 1, name: "Add source" },
      ]}
      name="Add source"
    />
    <Card>
      <CardContent>
        <SourceForm />
      </CardContent>
    </Card>
  </div>
);

export default AiSourceAddPage;
