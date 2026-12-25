"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormContext } from "react-hook-form";

import ChoiceField from "@/components/partials/admin/ChoiceField";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { fetchCategoriesTree } from "@/services/admin-category.service";
import { fetchEvents } from "@/services/admin-event.service";
import type { TCategory } from "@/types/admin-category.type";
import AdditionalCategoriesInput from "../AdditionalCategoriesInput";
import type { NewsFormData } from "../schema";
import TagsInput from "../TagsInput";

export type TCategoryOption = { _id: string; name: string; depth: number };

const LAYOUTS = ["default", "standard", "featured", "minimal"] as const;

const flatten = (categories: TCategory[] = [], depth = 0): TCategoryOption[] =>
  categories.flatMap(({ _id, name, children }) => [
    { _id, name, depth },
    ...flatten(children, depth + 1),
  ]);

const CategoriesAndTags = () => {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<NewsFormData>();

  const { data: events } = useQuery({
    queryKey: ["events", "active"],
    queryFn: () =>
      fetchEvents({ sort: "-published_at", limit: 100, status: "active" }),
  });

  const { data: categories } = useQuery({
    queryKey: ["categories", "tree", "active"],
    queryFn: () =>
      fetchCategoriesTree({ sort: "sequence", limit: 100, status: "active" }),
  });
  const options = flatten(categories?.data);

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Categories, event and tags</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <FormControlLabel htmlFor="category">Category *</FormControlLabel>
            {/* The key selects the saved value once the options are here. */}
            <FormControl
              key={options.length}
              as="select"
              id="category"
              aria-invalid={!!errors.category}
              {...register("category")}
            >
              <option value="">Select a category</option>
              {options.map(({ _id, name, depth }) => (
                <option key={_id} value={_id}>
                  {"– ".repeat(depth) + name}
                </option>
              ))}
            </FormControl>
            {errors.category && (
              <FormControlError>{errors.category.message}</FormControlError>
            )}
          </div>

          <AdditionalCategoriesInput options={options} />
        </div>

        <div>
          <FormControlLabel htmlFor="event">Event</FormControlLabel>
          <FormControl
            key={events?.data?.length}
            as="select"
            id="event"
            {...register("event")}
          >
            <option value="">No event</option>
            {events?.data?.map((event) => (
              <option key={event._id} value={event._id}>
                {event.name}
              </option>
            ))}
          </FormControl>
        </div>

        <TagsInput name="tags" label="Tags" placeholder="Add a tag" />

        <ChoiceField
          label="Layout"
          options={LAYOUTS}
          value={watch("layout")}
          onChange={(layout) =>
            setValue("layout", layout, { shouldDirty: true })
          }
        />
      </CardContent>
    </Card>
  );
};

export default CategoriesAndTags;
