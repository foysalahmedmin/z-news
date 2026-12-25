"use client";

import FilterTabs from "@/components/partials/admin/FilterTabs";
import ListCard, { ListRow } from "@/components/partials/admin/ListCard";
import PageHeader from "@/components/partials/admin/PageHeader";
import { fetchAiAuditLogs } from "@/services/admin-ai-automation.service";
import type { TAiAuditLog } from "@/types/admin-ai-automation.type";
import { formatDateEn } from "@/utils/formatDate";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

const FILTERS = [
  ["", "All"],
  ["ai-setting", "Settings"],
  ["ai-source", "Sources"],
  ["ai-run", "Runs"],
] as const;

type TFilter = (typeof FILTERS)[number][0];

const ACTIONS: Record<string, string> = {
  "ai-setting.update": "changed the settings",
  "ai-setting.stop": "stopped everything",
  "ai-source.create": "added a source",
  "ai-source.update": "changed a source",
  "ai-source.review-terms": "reviewed the terms of a source",
  "ai-source.delete": "moved a source to the recycle bin",
  "ai-source.restore": "restored a source",
  "ai-source.delete-permanent": "deleted a source for good",
  "ai-run.start": "started a run",
  "ai-run.cancel": "cancelled a run",
};

const LINKS: Partial<Record<string, [path: string, label: string]>> = {
  "ai-source": ["sources", "Open the source"],
  "ai-run": ["runs", "Open the run"],
};

const show = (value: unknown): string => {
  if (value === null || value === undefined || value === "") return "nothing";
  if (Array.isArray(value)) return value.map(show).join(", ") || "nothing";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "string" && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(value)) {
    return formatDateEn(value, true);
  }
  return typeof value === "object" ? JSON.stringify(value) : String(value);
};

const AuditRow: React.FC<{ entry: TAiAuditLog }> = ({ entry }) => {
  const link =
    entry.action !== "ai-source.delete-permanent"
      ? LINKS[entry.entity_type]
      : undefined;

  return (
    <ListRow
      actions={
        <time
          dateTime={entry.created_at}
          className="text-muted-foreground text-sm tabular-nums"
        >
          {formatDateEn(entry.created_at, true)}
        </time>
      }
    >
      <p>
        <span className="font-medium">
          {entry.actor?.name || "Deleted user"}
        </span>{" "}
        {ACTIONS[entry.action] || entry.action}
      </p>
      {!!entry.changes?.length && (
        <ul className="text-muted-foreground space-y-1">
          {entry.changes.map(({ field, before, after }) => (
            <li key={field} className="wrap-anywhere">
              <span className="text-foreground inline-block first-letter:uppercase">
                {field.replace(/[._]/g, " ")}
              </span>
              : {show(before)} → {show(after)}
            </li>
          ))}
        </ul>
      )}
      {entry.reason && <p className="wrap-anywhere">“{entry.reason}”</p>}
      {link && (
        <Link
          href={`/admin/ai-automation/${link[0]}/${entry.entity_id}`}
          className="hover:text-accent inline-block underline underline-offset-4"
        >
          {link[1]}
        </Link>
      )}
    </ListRow>
  );
};

const AiAuditLogPage = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [type, setType] = useState<TFilter>("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["ai-audit-log", { type, page, limit }],
    queryFn: () =>
      fetchAiAuditLogs({
        page,
        limit,
        sort: "-created_at",
        ...(type && { entity_type: type }),
      }),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="space-y-6">
      <PageHeader name="Audit Log" />
      <ListCard
        header={
          <FilterTabs
            label="Changes to show"
            options={FILTERS}
            value={type}
            onChange={(value) => {
              setType(value);
              setPage(1);
            }}
          />
        }
        items={data?.data}
        isLoading={isLoading}
        isError={isError}
        empty="Nothing has been changed yet."
        paging={{
          total: data?.meta?.total || 0,
          page,
          limit,
          setPage,
          setLimit,
        }}
        renderItem={(entry) => <AuditRow key={entry._id} entry={entry} />}
      />
    </div>
  );
};

export default AiAuditLogPage;
