"use client";

import { Plus } from "lucide-react";
import type React from "react";
import { useId, useState } from "react";
import { useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/Button";
import { FormControl, FormControlLabel } from "@/components/ui/FormControl";
import RemovableTag from "../RemovableTag";
import type { NewsFormData } from "../schema";

type TagsInputProps = {
  name: "tags" | "seo.keywords";
  label: string;
  placeholder: string;
};

const TagsInput = ({ name, label, placeholder }: TagsInputProps) => {
  const id = useId();
  const { setValue, watch } = useFormContext<NewsFormData>();
  const [inputValue, setInputValue] = useState("");
  const tags = (watch(name as "tags") as string[]) || [];

  const setTags = (value: string[]) =>
    setValue(name as "tags", value, { shouldDirty: true });

  const addTag = () => {
    const tag = inputValue.trim();
    if (tag && !tags.includes(tag)) setTags([...tags, tag]);
    setInputValue("");
  };

  return (
    <div>
      <FormControlLabel htmlFor={id}>{label}</FormControlLabel>
      <div className="flex gap-2">
        <FormControl
          id={id}
          enterKeyHint="done"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={placeholder}
          onKeyDown={(e: React.KeyboardEvent) => {
            // Bangla keyboards confirm a letter with Enter, too.
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            addTag();
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="border-border h-11 md:h-10"
          onClick={addTag}
        >
          <Plus className="size-4" />
          Add
        </Button>
      </div>
      {tags.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <RemovableTag
              key={tag}
              onRemove={() => setTags(tags.filter((t) => t !== tag))}
            >
              {tag}
            </RemovableTag>
          ))}
        </ul>
      )}
    </div>
  );
};

export default TagsInput;
