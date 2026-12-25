import PageHeader from "@/components/partials/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import MediaForm from "../_components/MediaForm";

const MediaAddPage = () => (
  <div className="space-y-6">
    <PageHeader
      name="Add media"
      breadcrumbs={[
        { index: 0, name: "Media", path: "/admin/media" },
        { index: 1, name: "Add media" },
      ]}
    />
    <Card>
      <CardContent>
        <MediaForm />
      </CardContent>
    </Card>
  </div>
);

export default MediaAddPage;
