"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";

import FormActions from "@/components/partials/admin/FormActions";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { Switch } from "@/components/ui/Switch";
import { fetchCategories } from "@/services/admin-category.service";
import {
  createTemplate,
  updateTemplate,
  type TTemplate,
} from "@/services/template.service";
import type { ErrorResponse } from "@/types/response.type";

// The editor needs the browser's DOM, see NewsArticleForm/ContentEditor.
const RichTextEditor = dynamic(() => import("@/components/ui/RichTextEditor"), {
  ssr: false,
});

const LIST_URL = "/admin/content-templates";

const templateSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: z.string(),
  category: z.string(),
  html: z
    .string()
    .refine(
      (html) => html.replace(/<(?!img|video|iframe)[^>]*>/g, "").trim(),
      "Write the text the article starts with",
    ),
  is_active: z.boolean(),
});

type TemplateFormData = z.infer<typeof templateSchema>;

type TemplateFormProps = {
  /** The template to edit, with its text as HTML; left out when adding one. */
  template?: TTemplate & { html: string };
};

const TemplateForm: React.FC<TemplateFormProps> = ({ template }) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: categories } = useQuery({
    queryKey: ["categories", "all"],
    queryFn: () => fetchCategories({ limit: 100 }),
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TemplateFormData>({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: template?.name || "",
      description: template?.description || "",
      category: template?.category?._id || "",
      html: template?.html || "",
      is_active: template?.is_active ?? true,
    },
  });

  const { mutate, isPending } = useMutation({
    mutationFn: ({ html, category, ...values }: TemplateFormData) => {
      const payload = { ...values, structure: { html } };
      return template
        ? updateTemplate(template._id, {
            ...payload,
            category: category || null,
          })
        : createTemplate({ ...payload, category: category || undefined });
    },
    onSuccess: () => {
      toast.success("Template saved");
      queryClient.invalidateQueries({ queryKey: ["templates"] });
      queryClient.invalidateQueries({ queryKey: ["template", template?._id] });
      router.push(LIST_URL);
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The template could not be saved",
      );
    },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => mutate(values))}
      className="space-y-4"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <FormControlLabel htmlFor="name">Name *</FormControlLabel>
          <FormControl
            id="name"
            placeholder="Match report"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          {errors.name && (
            <FormControlError>{errors.name.message}</FormControlError>
          )}
        </div>

        <div>
          <FormControlLabel htmlFor="category">Category</FormControlLabel>
          <FormControl as="select" id="category" {...register("category")}>
            <option value="">Any category</option>
            {/* Set again when the list arrives, or the select shows none. */}
            {!categories && template?.category && (
              <option value={template.category._id}>
                {template.category.name}
              </option>
            )}
            {categories?.data?.map(({ _id, name }) => (
              <option key={_id} value={_id}>
                {name}
              </option>
            ))}
          </FormControl>
        </div>
      </div>

      <div>
        <FormControlLabel htmlFor="description">Description</FormControlLabel>
        <FormControl
          id="description"
          placeholder="When to use it"
          {...register("description")}
        />
      </div>

      <div>
        <p className="mb-1 text-sm font-medium">Text *</p>
        <RichTextEditor
          value={watch("html")}
          onChange={(html) => setValue("html", html)}
          error={errors.html?.message}
          uploadFileCategory="news-content"
        />
      </div>

      <Switch
        id="is_active"
        label="Offer it when writing an article"
        checked={watch("is_active")}
        onChange={(checked) => setValue("is_active", checked)}
      />

      <FormActions
        label={template ? "Save changes" : "Create template"}
        cancelUrl={LIST_URL}
        isPending={isPending}
      />
    </form>
  );
};

export default TemplateForm;
