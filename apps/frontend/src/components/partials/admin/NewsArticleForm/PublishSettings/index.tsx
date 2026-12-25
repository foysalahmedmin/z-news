"use client";

import type React from "react";
import { useFormContext } from "react-hook-form";

import ChoiceField from "@/components/partials/admin/ChoiceField";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  FormControl,
  FormControlHelper,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { Switch } from "@/components/ui/Switch";
import useRole from "@/hooks/states/useRole";
import { allowedStatuses } from "@/utils/allowedStatuses";
import { toDateInput } from "@/utils/dateInput";
import type { NewsFormData } from "../schema";

const STATUSES = [
  "draft",
  "pending",
  "scheduled",
  "published",
  "archived",
] as const;
const PLACEMENT_STATUSES = [
  "draft",
  "pending",
  "published",
  "archived",
] as const;

type TDateField =
  | "published_at"
  | "expired_at"
  | "headline_published_at"
  | "headline_expired_at"
  | "break_published_at"
  | "break_expired_at";

const DateField = ({
  name,
  label,
  after,
}: {
  name: TDateField;
  label: string;
  /** The field this date cannot come before. */
  after?: TDateField;
}) => {
  const { setValue, watch } = useFormContext<NewsFormData>();

  return (
    <div className="min-w-0">
      <FormControlLabel htmlFor={name}>{label}</FormControlLabel>
      <FormControl
        type="datetime-local"
        id={name}
        min={after && toDateInput(watch(after))}
        value={toDateInput(watch(name))}
        onChange={(e) =>
          setValue(
            name,
            e.target.value ? new Date(e.target.value) : undefined,
            {
              shouldDirty: true,
            },
          )
        }
      />
    </div>
  );
};

const SwitchRow = ({
  name,
  label,
  description,
}: {
  name: "is_news_headline" | "is_news_break" | "is_featured";
  label: string;
  description: string;
}) => {
  const { setValue, watch } = useFormContext<NewsFormData>();

  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <FormControlLabel htmlFor={name} className="mb-0">
          {label}
        </FormControlLabel>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <Switch
        id={name}
        checked={!!watch(name)}
        onChange={(checked) => setValue(name, checked, { shouldDirty: true })}
      />
    </div>
  );
};

/** Status and dates of the article's own entry in the headlines or breaks. */
const Placement = ({ kind }: { kind: "headline" | "break" }) => {
  const { register, watch } = useFormContext<NewsFormData>();
  const { isEditorial } = useRole();

  return (
    <div className="bg-muted/50 mt-3 grid gap-4 rounded-md p-4 md:grid-cols-3">
      <div>
        <FormControlLabel htmlFor={`${kind}_status`}>Status</FormControlLabel>
        <FormControl
          as="select"
          id={`${kind}_status`}
          className="capitalize"
          {...register(`${kind}_status`)}
        >
          {allowedStatuses(
            PLACEMENT_STATUSES,
            isEditorial,
            watch(`${kind}_status`),
          ).map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </FormControl>
      </div>
      <DateField name={`${kind}_published_at`} label="Publish date" />
      <DateField
        name={`${kind}_expired_at`}
        label="Expiry date"
        after={`${kind}_published_at`}
      />
    </div>
  );
};

const PublishSettings: React.FC = () => {
  const { setValue, watch } = useFormContext<NewsFormData>();
  const { isEditorial } = useRole();
  const status = watch("status");

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Publishing</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <ChoiceField
            label="Status"
            options={allowedStatuses(STATUSES, isEditorial, status)}
            value={status}
            onChange={(value) =>
              setValue("status", value, { shouldDirty: true })
            }
          />
          {status === "scheduled" && (
            <FormControlHelper>
              Goes live by itself on the publish date.
            </FormControlHelper>
          )}
          {!isEditorial && (
            <FormControlHelper>
              Pending sends it to the newsroom, who publish it.
            </FormControlHelper>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <DateField name="published_at" label="Publish date" />
          <DateField
            name="expired_at"
            label="Expiry date (optional)"
            after="published_at"
          />
        </div>

        <div className="divide-y border-y [&>*]:py-4">
          {isEditorial && (
            <SwitchRow
              name="is_featured"
              label="Featured"
              description="Show in the featured stories"
            />
          )}
          <div>
            <SwitchRow
              name="is_news_headline"
              label="Headline"
              description="Show in the headline ticker"
            />
            {watch("is_news_headline") && <Placement kind="headline" />}
          </div>
          <div>
            <SwitchRow
              name="is_news_break"
              label="Breaking news"
              description="Show in the breaking news bar"
            />
            {watch("is_news_break") && <Placement kind="break" />}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PublishSettings;
