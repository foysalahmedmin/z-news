import NewsArticleForm from "@/components/partials/admin/NewsArticleForm";
import PageHeader from "@/components/partials/admin/PageHeader";

const NewsArticleAddPage = () => (
  <div className="space-y-6">
    <PageHeader
      name="Add article"
      breadcrumbs={[
        { index: 0, name: "News Articles", path: "/admin/news-articles" },
        { index: 1, name: "Add article" },
      ]}
    />
    <NewsArticleForm mode="add" />
  </div>
);

export default NewsArticleAddPage;
