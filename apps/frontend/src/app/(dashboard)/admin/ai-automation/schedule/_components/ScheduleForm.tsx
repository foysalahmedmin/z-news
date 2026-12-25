"use client";

import CheckField from "@/components/partials/admin/CheckField";
import FormField from "@/components/partials/admin/FormField";
import { Button } from "@/components/ui/Button";
import { FormControl, FormControlError } from "@/components/ui/FormControl";
import { updateAiSetting } from "@/services/admin-ai-automation.service";
import type { TAiSetting } from "@/types/admin-ai-automation.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { toastError } from "../../_components/toastError";

type TValues = {
  times: string[];
  timezone: string;
  grace_minutes: number;
  min_gap_minutes: number;
  is_collecting: boolean;
  window_hours: number;
  max_parallel_hosts: number;
  request_gap: number;
  run_now_per_hour: number;
};

type TNumberField = {
  [K in keyof TValues]: TValues[K] extends number ? K : never;
}[keyof TValues];

/** When the runs start and how carefully the outlets are read. */
const ScheduleForm: React.FC<{ setting: TAiSetting }> = ({ setting }) => {
  const queryClient = useQueryClient();
  const { schedule, collector, limits } = setting;
  const [time, setTime] = useState("");
  const [timeError, setTimeError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<TValues>({
    defaultValues: {
      times: schedule.times,
      timezone: schedule.timezone,
      grace_minutes: schedule.grace_minutes,
      min_gap_minutes: schedule.min_gap_minutes,
      is_collecting: collector.enabled,
      window_hours: collector.window_hours,
      max_parallel_hosts: collector.max_parallel_hosts,
      request_gap: collector.min_request_gap_ms / 1000,
      run_now_per_hour: limits.run_now_per_hour,
    },
  });
  const times = watch("times");

  // Browsers leave out some names, perhaps the one in use.
  const zones = [
    ...new Set([schedule.timezone, ...Intl.supportedValuesOf("timeZone")]),
  ].sort();

  const setTimes = (value: string[]) =>
    setValue("times", [...value].sort(), { shouldDirty: true });

  const addTime = () => {
    if (!time) return setTimeError("Pick a time first");
    if (times.includes(time)) return setTimeError(`${time} is already there`);
    if (times.length >= 24) return setTimeError("At most 24 times a day");
    setTimes([...times, time]);
    setTime("");
    setTimeError("");
  };

  const { mutate, isPending } = useMutation({
    mutationFn: (values: TValues) =>
      updateAiSetting({
        schedule: {
          times: values.times,
          timezone: values.timezone,
          grace_minutes: values.grace_minutes,
          min_gap_minutes: values.min_gap_minutes,
        },
        collector: {
          enabled: values.is_collecting,
          window_hours: values.window_hours,
          max_parallel_hosts: values.max_parallel_hosts,
          min_request_gap_ms: Math.round(values.request_gap * 1000),
        },
        limits: { run_now_per_hour: values.run_now_per_hour },
      }),
    onSuccess: (response) => {
      toast.success("Schedule saved");
      queryClient.setQueryData(["ai-setting"], response);
    },
    onError: toastError,
  });

  const number = (
    name: TNumberField,
    label: string,
    [min, max]: [number, number],
    helper?: string,
  ) => (
    <FormField
      id={name}
      label={label}
      helper={helper}
      error={errors[name]?.message}
    >
      <FormControl
        type="number"
        id={name}
        min={min}
        max={max}
        aria-invalid={!!errors[name]}
        {...register(name, {
          valueAsNumber: true,
          validate: (value) =>
            (Number.isInteger(value) && value >= min && value <= max) ||
            `Use a whole number from ${min} to ${max}`,
        })}
      />
    </FormField>
  );

  return (
    <form
      noValidate
      onSubmit={handleSubmit((values) => mutate(values))}
      className="space-y-6"
    >
      <fieldset className="space-y-4">
        <legend className="mb-3 text-lg font-semibold">Times of the day</legend>
        {times.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {times.map((value) => (
              <li
                key={value}
                className="flex items-center rounded-md border ps-3 text-sm font-medium tabular-nums"
              >
                {value}
                <button
                  type="button"
                  aria-label={`Remove ${value}`}
                  onClick={() => setTimes(times.filter((t) => t !== value))}
                  className="text-muted-foreground hover:text-foreground flex size-10 cursor-pointer items-center justify-center md:size-9"
                >
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            No times: runs start only by hand.
          </p>
        )}
        <div className="grid items-start gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="time" className="mb-1 block text-sm font-medium">
              Add a time
            </label>
            <div className="flex gap-2">
              <FormControl
                type="time"
                id="time"
                value={time}
                aria-invalid={!!timeError}
                onChange={(e) => {
                  setTime(e.target.value);
                  setTimeError("");
                }}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  addTime();
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="border-border h-11 shrink-0 md:h-10"
                onClick={addTime}
              >
                <Plus className="size-4" /> Add
              </Button>
            </div>
            {timeError && <FormControlError>{timeError}</FormControlError>}
          </div>
          <FormField id="timezone" label="Time zone">
            <FormControl as="select" id="timezone" {...register("timezone")}>
              {zones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone.replaceAll("_", " ")}
                </option>
              ))}
            </FormControl>
          </FormField>
          {number(
            "min_gap_minutes",
            "Smallest gap between two runs",
            [15, 1440],
            "Minutes",
          )}
          {number(
            "grace_minutes",
            "Late start allowed",
            [1, 720],
            "Minutes. A run that could not start by then counts as missed",
          )}
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-3 text-lg font-semibold">
          Collecting articles
        </legend>
        <CheckField
          label="Collect new articles in every run"
          field={register("is_collecting")}
        />
        <div className="grid items-start gap-4 md:grid-cols-2">
          {number(
            "window_hours",
            "How old an article may be",
            [1, 168],
            "Hours",
          )}
          {number(
            "request_gap",
            "Pause between two requests to one outlet",
            [1, 60],
            "Seconds. A longer pause in its robots.txt is kept",
          )}
          {number(
            "max_parallel_hosts",
            "Outlets read at the same time",
            [1, 20],
          )}
          {number("run_now_per_hour", "Runs by hand", [0, 60], "Per hour")}
        </div>
      </fieldset>

      <div className="flex justify-end border-t pt-4">
        <Button
          type="submit"
          className="h-11 max-md:flex-1 md:h-10"
          disabled={!isDirty}
          isLoading={isPending}
        >
          {isPending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
};

export default ScheduleForm;
