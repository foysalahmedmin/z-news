"use client";

import NewsList from "@/components/partials/admin/NewsList";
import PageHeader from "@/components/partials/admin/PageHeader";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import useUser from "@/hooks/states/useUser";
import { Calendar, Columns3, Plus, Table } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import NewsArticlesCalendarSection from "./_components/NewsArticlesCalendarSection";
import NewsArticlesWorkflowKanbanSection from "./_components/NewsArticlesWorkflowKanbanSection";

const VIEWS = [
  { mode: "table", label: "Table", Icon: Table },
  { mode: "calendar", label: "Calendar", Icon: Calendar },
  { mode: "kanban", label: "Workflow board", Icon: Columns3 },
] as const;

const NewsArticlesPage = () => {
  const { user } = useUser();
  // Set by the search box in the admin header.
  const search = useSearchParams().get("search") || "";
  const [view, setView] = useState<(typeof VIEWS)[number]["mode"]>("table");

  return (
    <div className="space-y-6">
      <PageHeader
        name="News Articles"
        slot={
          <>
            <div
              className="flex rounded-md border"
              role="group"
              aria-label="View"
            >
              {VIEWS.map(({ mode, label, Icon }) => (
                <Button
                  key={mode}
                  variant={view === mode ? "default" : "ghost"}
                  size="none"
                  className="size-10"
                  onClick={() => setView(mode)}
                  aria-label={label}
                  aria-pressed={view === mode}
                  title={label}
                >
                  <Icon className="size-4" />
                </Button>
              ))}
            </div>

            {["super-admin", "admin", "author"].includes(
              user?.info?.role || "",
            ) && (
              <Link
                className={buttonVariants()}
                href="/admin/news-articles/add"
              >
                <Plus className="size-4" />
                Add article
              </Link>
            )}
          </>
        }
      />

      {view === "table" && <NewsList key={search} initialSearch={search} />}

      {view === "calendar" && (
        <Card>
          <CardContent>
            <NewsArticlesCalendarSection />
          </CardContent>
        </Card>
      )}

      {view === "kanban" && <NewsArticlesWorkflowKanbanSection />}
    </div>
  );
};

export default NewsArticlesPage;
