"use client";

import { useQuery } from "@tanstack/react-query";
import { Edit, Globe } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import PageHeader from "@/components/partials/admin/PageHeader";
import Loader from "@/components/partials/admin/Loader";
import { buttonVariants } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import {
  Tabs,
  TabsContent,
  TabsItem,
  TabsList,
  TabsTrigger,
} from "@/components/ui/Tabs";
import { cn } from "@/lib/utils";
import { fetchNews } from "@/services/admin-news.service";
import NewsArticleHistorySection from "./_components/NewsArticleHistorySection";
import NewsArticleInfoSection from "./_components/NewsArticleInfoSection";
import NewsArticleMediaSection from "./_components/NewsArticleMediaSection";
import NewsArticleOverviewSection from "./_components/NewsArticleOverviewSection";
import NewsArticleWorkflowSection from "./_components/NewsArticleWorkflowSection";

const NewsArticleDetailsPage = () => {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const {
    data: newsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["news", id],
    queryFn: () => fetchNews(id!),
    enabled: !!id,
  });

  if (isLoading) return <Loader />;

  if (error || !newsData?.data) {
    return (
      <div role="alert" className="space-y-4 py-16 text-center">
        <p className="text-muted-foreground">
          This article could not be opened. It may have been deleted.
        </p>
        <Link
          href="/admin/news-articles"
          className={buttonVariants({ variant: "outline" })}
        >
          All articles
        </Link>
      </div>
    );
  }

  const news = newsData.data;

  return (
    <div className="space-y-6">
      <PageHeader
        name="Article"
        breadcrumbs={[
          { index: 0, name: "News Articles", path: "/admin/news-articles" },
          { index: 1, name: news.title },
        ]}
        slot={
          <>
            {news.status === "published" && (
              <a
                href={`/news/${news.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "border-border",
                )}
              >
                <Globe className="size-4" />
                View on site
              </a>
            )}
            <Link
              href={`/admin/news-articles/edit/${news._id}`}
              className={buttonVariants()}
            >
              <Edit className="size-4" />
              Edit
            </Link>
          </>
        }
      />

      <Card>
        <CardContent>
          <NewsArticleInfoSection news={news} />
        </CardContent>
      </Card>

      <Card>
        <Tabs value={"overview"}>
          <CardHeader className="pb-0">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="content">Text</TabsTrigger>
              <TabsTrigger value="media">Media</TabsTrigger>
              <TabsTrigger value="workflow">Workflow</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>
          </CardHeader>
          <CardContent>
            <TabsContent>
              <TabsItem value="overview">
                <NewsArticleOverviewSection news={news || {}} />
              </TabsItem>
              <TabsItem value="content">
                <div
                  className="prose dark:prose-invert mx-auto"
                  dangerouslySetInnerHTML={{ __html: news.content }}
                />
              </TabsItem>
              <TabsItem value="media">
                <NewsArticleMediaSection news={news || {}} />
              </TabsItem>
              <TabsItem value="workflow">
                <NewsArticleWorkflowSection news={news} />
              </TabsItem>
              <TabsItem value="history">
                <NewsArticleHistorySection news={news} />
              </TabsItem>
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>
    </div>
  );
};

export default NewsArticleDetailsPage;
