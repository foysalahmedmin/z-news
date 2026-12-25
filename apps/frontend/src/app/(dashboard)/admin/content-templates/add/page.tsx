import PageHeader from "@/components/partials/admin/PageHeader";
import TemplateForm from "@/components/partials/admin/TemplateForm";
import { Card, CardContent } from "@/components/ui/Card";

export default function ContentTemplateAddPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        name="Add template"
        breadcrumbs={[
          {
            index: 0,
            name: "Article Templates",
            path: "/admin/content-templates",
          },
          { index: 1, name: "Add template" },
        ]}
      />
      <Card>
        <CardContent>
          <TemplateForm />
        </CardContent>
      </Card>
    </div>
  );
}
