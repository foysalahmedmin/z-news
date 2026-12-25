"use client";

import FormField from "@/components/partials/admin/FormField";
import { Button } from "@/components/ui/Button";
import { FormControl } from "@/components/ui/FormControl";
import {
  createAiSource,
  fetchAiSetting,
  testAiSource,
  updateAiSource,
} from "@/services/admin-ai-automation.service";
import type {
  TAiSource,
  TAiSourceConfig,
  TAiSourcePayload,
} from "@/types/admin-ai-automation.type";
import { fromDateInput, toDateInput } from "@/utils/dateInput";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { toastError } from "../../_components/toastError";
import SourceTest, { isTestOpen, useSourceTest } from "./SourceTest";

// Lists are typed as one entry per line.
type TValues = {
  name: string;
  homepage_url: string;
  feed_urls: string;
  sitemap_urls: string;
  listing_urls: string;
  allowed_hosts: string;
  live_url_patterns: string;
  link: string;
  title: string;
  content: string;
  published_at: string;
  exclude: string;
  priority: number;
  schedule_slots: string[];
  max_items_per_run: number;
  max_items_per_day: string;
  paused_until: string;
};

const PRIORITIES = {
  1: "1, read first",
  2: "2",
  3: "3, normal",
  4: "4",
  5: "5, read last",
};

const toText = (lines?: string[]) => (lines ?? []).join("\n");
const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const isAddress = (text: string) =>
  /^https?:\/\/\S+\.\S+$/i.test(text.trim()) ||
  "Write the full address, with https://";

const areAddresses = (text: string) => {
  const wrong = toLines(text).find((line) => isAddress(line) !== true);
  return !wrong || `Not a full address: ${wrong}`;
};

const toConfig = (values: TValues): TAiSourceConfig => {
  const { link, title, content, published_at } = values;
  const exclude = toLines(values.exclude);
  const others = toLines(values.allowed_hosts);
  const homepage_url = values.homepage_url.trim();
  return {
    homepage_url,
    feed_urls: toLines(values.feed_urls),
    sitemap_urls: toLines(values.sitemap_urls),
    listing_urls: toLines(values.listing_urls),
    allowed_hosts: others.length
      ? [new URL(homepage_url).hostname.replace(/^www\./, ""), ...others]
      : [],
    live_url_patterns: toLines(values.live_url_patterns),
    // An emptied field has to go: only what is filled in is sent.
    selectors: {
      ...Object.fromEntries(
        Object.entries({ link, title, content, published_at })
          .map(([key, value]) => [key, value.trim()])
          .filter(([, value]) => value),
      ),
      ...(exclude.length && { exclude }),
    },
  };
};

const between = (min: number, max: number) => ({
  valueAsNumber: true,
  validate: (value: number) =>
    (Number.isInteger(value) && value >= min && value <= max) ||
    `Use a whole number from ${min} to ${max}`,
});

type SourceFormProps = {
  /** The source to edit; left out when adding one. */
  source?: TAiSource;
};

const SourceForm: React.FC<SourceFormProps> = ({ source }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [testId, setTestId] = useState<string>();

  const { data: setting } = useQuery({
    queryKey: ["ai-setting"],
    queryFn: fetchAiSetting,
  });
  const times = setting?.data?.schedule.times ?? [];

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<TValues>({
    defaultValues: {
      name: source?.name ?? "",
      homepage_url: source?.homepage_url ?? "",
      feed_urls: toText(source?.feed_urls),
      sitemap_urls: toText(source?.sitemap_urls),
      listing_urls: toText(source?.listing_urls),
      // The homepage's own host is always allowed and need not be shown.
      allowed_hosts: toText(
        source?.allowed_hosts.filter((host) => host !== source.host),
      ),
      live_url_patterns: toText(source?.live_url_patterns),
      link: source?.selectors?.link ?? "",
      title: source?.selectors?.title ?? "",
      content: source?.selectors?.content ?? "",
      published_at: source?.selectors?.published_at ?? "",
      exclude: toText(source?.selectors?.exclude),
      priority: source?.priority ?? 3,
      schedule_slots: source?.schedule_slots ?? [],
      max_items_per_run: source?.max_items_per_run ?? 20,
      max_items_per_day: source?.max_items_per_day?.toString() ?? "",
      paused_until: toDateInput(source?.paused_until),
    },
  });

  const hasAddress = () => {
    const { feed_urls, sitemap_urls, listing_urls } = getValues();
    return (
      !!toLines(feed_urls + "\n" + sitemap_urls + "\n" + listing_urls).length ||
      "Give at least one feed, sitemap or listing page"
    );
  };

  const save = useMutation({
    mutationFn: (values: TValues) => {
      const payload: TAiSourcePayload = {
        ...toConfig(values),
        name: values.name.trim(),
        priority: Number(values.priority),
        schedule_slots: values.schedule_slots,
        max_items_per_run: values.max_items_per_run,
        max_items_per_day: values.max_items_per_day
          ? Number(values.max_items_per_day)
          : null,
      };
      return source
        ? updateAiSource(source._id, {
            ...payload,
            paused_until: fromDateInput(values.paused_until) ?? null,
          })
        : createAiSource(payload);
    },
    onSuccess: ({ data: saved }) => {
      toast.success(
        source ? "Source saved" : "Source added. Now review its terms.",
      );
      queryClient.invalidateQueries({ queryKey: ["ai-sources"] });
      if (source) {
        queryClient.invalidateQueries({ queryKey: ["ai-source", source._id] });
      } else if (saved) {
        router.push(`/admin/ai-automation/sources/${saved._id}`);
      }
    },
    onError: toastError,
  });

  const test = useMutation({
    mutationFn: () => testAiSource(toConfig(getValues())),
    onSuccess: ({ data: command }) => setTestId(command?.command_id),
    onError: toastError,
  });
  const { data: answer, isError: isAnswerMissing } = useSourceTest(testId);
  const isTesting =
    test.isPending ||
    (!!testId && !isAnswerMissing && isTestOpen(answer?.data));

  const handleTest = async () => {
    const isReady = await trigger(
      ["homepage_url", "feed_urls", "sitemap_urls", "listing_urls"],
      { shouldFocus: true },
    );
    if (isReady) test.mutate();
  };

  const lines = (
    name: "feed_urls" | "sitemap_urls" | "listing_urls",
    label: string,
    helper: string,
  ) => (
    <FormField
      id={name}
      label={label}
      helper={helper}
      error={errors[name]?.message}
    >
      <FormControl
        as="textarea"
        id={name}
        inputMode="url"
        className="min-h-20"
        aria-invalid={!!errors[name]}
        {...register(name, {
          validate: {
            areAddresses,
            ...(name === "feed_urls" && { hasAddress }),
          },
        })}
      />
    </FormField>
  );

  const text = (
    name:
      | "link"
      | "title"
      | "content"
      | "published_at"
      | "exclude"
      | "allowed_hosts"
      | "live_url_patterns",
    label: string,
    helper?: string,
    isLong = false,
  ) => (
    <FormField id={name} label={label} helper={helper}>
      <FormControl
        as={isLong ? "textarea" : "input"}
        id={name}
        className={isLong ? "min-h-20" : undefined}
        spellCheck={false}
        {...register(name)}
      />
    </FormField>
  );

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => save.mutate(values))}
      className="space-y-6"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="name" label="Name *" error={errors.name?.message}>
          <FormControl
            id="name"
            aria-invalid={!!errors.name}
            {...register("name", {
              validate: (name) =>
                name.trim().length >= 2 || "Give the outlet's name",
              maxLength: { value: 100, message: "Use at most 100 characters" },
            })}
          />
        </FormField>
        <FormField
          id="homepage_url"
          label="Homepage *"
          error={errors.homepage_url?.message}
          helper={
            source && "With another domain the terms have to be reviewed again"
          }
        >
          <FormControl
            type="url"
            id="homepage_url"
            placeholder="https://"
            aria-invalid={!!errors.homepage_url}
            {...register("homepage_url", { validate: isAddress })}
          />
        </FormField>
      </div>

      <fieldset className="space-y-4">
        <legend className="mb-1 text-lg font-semibold">
          Where new articles are listed
        </legend>
        <p className="text-muted-foreground text-sm">
          One address per line. A feed is the best choice; a listing page is the
          last resort.
        </p>
        {lines("feed_urls", "Feeds", "RSS or Atom")}
        <div className="grid gap-4 md:grid-cols-2">
          {lines("sitemap_urls", "Sitemaps", "News sitemaps, in XML")}
          {lines("listing_urls", "Listing pages", "Pages with article links")}
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-lg font-semibold">
          How much and when
        </legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="priority" label="Priority">
            <FormControl as="select" id="priority" {...register("priority")}>
              {Object.entries(PRIORITIES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </FormControl>
          </FormField>
          <FormField
            id="max_items_per_run"
            label="Articles per run"
            error={errors.max_items_per_run?.message}
          >
            <FormControl
              type="number"
              id="max_items_per_run"
              min={1}
              max={100}
              aria-invalid={!!errors.max_items_per_run}
              {...register("max_items_per_run", between(1, 100))}
            />
          </FormField>
          <FormField
            id="max_items_per_day"
            label="Articles per day"
            helper="Empty: no limit"
            error={errors.max_items_per_day?.message}
          >
            <FormControl
              type="number"
              id="max_items_per_day"
              min={1}
              max={1000}
              aria-invalid={!!errors.max_items_per_day}
              {...register("max_items_per_day", {
                validate: (value) =>
                  !value || between(1, 1000).validate(Number(value)),
              })}
            />
          </FormField>
        </div>
        {times.length > 0 && (
          <div>
            <p id="slots" className="mb-1 text-sm font-medium">
              Read it only at
            </p>
            <div
              role="group"
              aria-labelledby="slots"
              className="flex flex-wrap gap-x-6 gap-y-1"
            >
              {times.map((time) => (
                <label
                  key={time}
                  className="flex min-h-11 cursor-pointer items-center gap-2 text-sm tabular-nums md:min-h-8"
                >
                  <input
                    type="checkbox"
                    value={time}
                    className="accent-accent size-5"
                    {...register("schedule_slots")}
                  />
                  {time}
                </label>
              ))}
            </div>
            <p className="text-muted-foreground mt-1 text-sm">
              Nothing ticked: in every run
            </p>
          </div>
        )}
        {source && (
          <FormField
            id="paused_until"
            label="Pause until"
            helper="Empty: not paused"
            className="sm:max-w-xs"
          >
            <FormControl
              type="datetime-local"
              id="paused_until"
              {...register("paused_until")}
            />
          </FormField>
        )}
      </fieldset>

      <details className="group border-t pt-4">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm font-medium md:min-h-0">
          Settings for pages that are not read well
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {text("content", "Article text", "CSS selector")}
          {text("title", "Headline", "CSS selector")}
          {text("published_at", "Publishing time", "CSS selector")}
          {text("link", "Links on listing pages", "CSS selector")}
          {text("exclude", "Leave out", "CSS selectors, one per line", true)}
          {text(
            "live_url_patterns",
            "Live pages",
            "Parts of the address, one per line, such as /live/",
            true,
          )}
          {text(
            "allowed_hosts",
            "Other domains it may read",
            "One per line. The homepage's domain is always allowed",
            true,
          )}
        </div>
      </details>

      {testId && <SourceTest id={testId} />}

      <div className="flex flex-wrap justify-end gap-3 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          className="h-11 max-md:flex-1 md:h-10"
          disabled={isTesting}
          onClick={handleTest}
        >
          {isTesting ? "Testing…" : "Test"}
        </Button>
        <Button
          type="submit"
          className="h-11 max-md:flex-1 md:h-10"
          isLoading={save.isPending}
        >
          {save.isPending ? "Saving…" : source ? "Save changes" : "Add source"}
        </Button>
      </div>
    </form>
  );
};

export default SourceForm;
