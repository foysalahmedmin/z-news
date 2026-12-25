import PageHeader from "@/components/partials/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import FileForm from "../_components/FileForm";

const FilesAddPage = () => (
  <div className="space-y-6">
    <PageHeader
      name="Add file"
      breadcrumbs={[
        { index: 0, name: "Files", path: "/admin/files" },
        { index: 1, name: "Add file" },
      ]}
    />
    <Card>
      <CardContent>
        <FileForm />
      </CardContent>
    </Card>
  </div>
);

export default FilesAddPage;
