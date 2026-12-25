"use client";

import DetailList from "@/components/partials/admin/DetailList";
import Loader from "@/components/partials/admin/Loader";
import PageHeader from "@/components/partials/admin/PageHeader";
import RecordMissing from "@/components/partials/admin/RecordMissing";
import { Card, CardContent } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import useRole from "@/hooks/states/useRole";
import {
  fetchAiSource,
  updateAiSource,
} from "@/services/admin-ai-automation.service";
import { formatDateEn } from "@/utils/formatDate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import SourceHealth from "../../_components/SourceHealth";
import { toastError } from "../../_components/toastError";
import SourceForm from "../_components/SourceForm";
import SourceTerms from "../_components/SourceTerms";

const LIST_URL = "/admin/ai-automation/sources";

const addresses = (urls: string[]) =>
  urls.length > 0 && (
    <span className="block space-y-1">
      {urls.map((url) => (
        <span key={url} className="block wrap-anywhere">
          {url}
        </span>
      ))}
    </span>
  );

const AiSourcePage = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { isAdmin } = useRole();

  const { data, isLoading } = useQuery({
    queryKey: ["ai-source", id],
    queryFn: () => fetchAiSource(id),
  });

  const { mutate: setEnabled, isPending } = useMutation({
    mutationFn: (is_enabled: boolean) => updateAiSource(id, { is_enabled }),
    onError: toastError,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["ai-source", id] });
      queryClient.invalidateQueries({ queryKey: ["ai-sources"] });
    },
  });

  if (isLoading) return <Loader />;

  const source = data?.data;
  if (!source) {
    return (
      <RecordMissing name="source" listUrl={LIST_URL} listLabel="All sources" />
    );
  }

  const { health } = source;
  const isPaused =
    !!source.paused_until && new Date(source.paused_until) > new Date();

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { index: 0, name: "Sources", path: LIST_URL },
          { index: 1, name: source.name },
        ]}
        name={source.name}
        slot={
          isAdmin &&
          (source.is_enabled || source.terms_reviewed) && (
            <Switch
              label="In use"
              checked={source.is_enabled}
              disabled={isPending}
              onChange={setEnabled}
            />
          )
        }
      />

      <Card>
        <CardContent>
          <DetailList
            items={[
              ["Health", <SourceHealth key="health" status={health.status} />],
              ["In use", !isAdmin && (source.is_enabled ? "Yes" : "No")],
              [
                "Paused until",
                isPaused && formatDateEn(source.paused_until, true),
              ],
              [
                "Last read",
                health.last_success_at
                  ? formatDateEn(health.last_success_at, true)
                  : "Never",
              ],
              [
                "Last new article",
                health.last_new_item_at &&
                  formatDateEn(health.last_new_item_at, true),
              ],
              [
                "Failed in a row",
                health.consecutive_failures > 0 && health.consecutive_failures,
              ],
              [
                "Last problem",
                health.last_error && (
                  <span className="wrap-anywhere">
                    {health.last_error} (
                    {formatDateEn(health.last_error_at, true)})
                  </span>
                ),
              ],
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3">
          <h2 className="text-lg font-semibold">Terms of use</h2>
          <SourceTerms source={source} />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {isAdmin ? (
            <SourceForm source={source} />
          ) : (
            <DetailList
              title="Settings"
              items={[
                ["Homepage", source.homepage_url],
                ["Feeds", addresses(source.feed_urls)],
                ["Sitemaps", addresses(source.sitemap_urls)],
                ["Listing pages", addresses(source.listing_urls)],
                ["Priority", source.priority],
                ["Articles per run", source.max_items_per_run],
                ["Articles per day", source.max_items_per_day || "No limit"],
                ["Read at", source.schedule_slots.join(", ") || "Every run"],
              ]}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AiSourcePage;
