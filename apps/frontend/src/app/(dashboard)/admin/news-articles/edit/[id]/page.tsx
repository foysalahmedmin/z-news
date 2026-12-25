"use client";

import NewsArticleForm from "@/components/partials/admin/NewsArticleForm";
import PageHeader from "@/components/partials/admin/PageHeader";
import { useParams } from "next/navigation";

const NewsArticleEditPage = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="space-y-6">
      <PageHeader
        name="Edit article"
        breadcrumbs={[
          { index: 0, name: "News Articles", path: "/admin/news-articles" },
          { index: 1, name: "Article", path: `/admin/news-articles/${id}` },
          { index: 2, name: "Edit" },
        ]}
      />
      <NewsArticleForm mode="edit" newsId={id} />
    </div>
  );
};

export default NewsArticleEditPage;
