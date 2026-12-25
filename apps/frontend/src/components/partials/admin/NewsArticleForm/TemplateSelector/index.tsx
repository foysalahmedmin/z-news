"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormContext } from "react-hook-form";
import { toast } from "react-toastify";

import { Card, CardContent } from "@/components/ui/Card";
import { FormControl, FormControlLabel } from "@/components/ui/FormControl";
import useAlert from "@/hooks/ui/useAlert";
import { fetchTemplates } from "@/services/template.service";
import type { NewsFormData } from "../schema";

// The editor works with HTML; a template holds BlockNote blocks.
const toHtml = async (structure: unknown): Promise<string> => {
  if (!Array.isArray(structure) || structure.length === 0) return "";
  const { BlockNoteEditor } = await import("@blocknote/core");
  return BlockNoteEditor.create().blocksToHTMLLossy(structure);
};

const TemplateSelector = () => {
  const confirm = useAlert();
  const { getValues, setValue } = useFormContext<NewsFormData>();

  const { data } = useQuery({
    queryKey: ["templates", { is_active: true }],
    queryFn: () => fetchTemplates({ is_active: true, limit: 100 }),
  });
  const templates = data?.data || [];

  const apply = async (id: string) => {
    const template = templates.find((t) => t._id === id);
    if (!template) return;

    const html = await toHtml(template.structure).catch(() => "");
    if (!html) {
      toast.error(`“${template.name}” has no content blocks to insert`);
      return;
    }

    const hasText = !!getValues("content")
      ?.replace(/<[^>]*>/g, "")
      .trim();
    const ok =
      !hasText ||
      (await confirm({
        title: "Replace the text?",
        message: `“${template.name}” takes the place of what you have written.`,
        confirmText: "Replace",
        cancelText: "Cancel",
      }));
    if (ok) setValue("content", html, { shouldDirty: true });
  };

  if (templates.length === 0) return null;

  return (
    <Card>
      <CardContent>
        <FormControlLabel htmlFor="template">
          Start from a template
        </FormControlLabel>
        <FormControl
          as="select"
          id="template"
          value=""
          onChange={(e) => apply(e.target.value)}
        >
          <option value="">Choose a template</option>
          {templates.map(({ _id, name }) => (
            <option key={_id} value={_id}>
              {name}
            </option>
          ))}
        </FormControl>
      </CardContent>
    </Card>
  );
};

export default TemplateSelector;
