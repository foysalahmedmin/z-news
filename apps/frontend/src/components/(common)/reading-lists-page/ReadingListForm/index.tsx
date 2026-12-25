"use client";

import { Button } from "@/components/ui/Button";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import {
  createReadingList,
  updateReadingList,
} from "@/services/bookmark.service";
import type { TReadingList } from "@/types/bookmark.type";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type ReadingListFormValues = {
  name: string;
  description: string;
  is_public: boolean;
};

type ReadingListFormProps = {
  /** The list to change; a new one is made without it. */
  list?: TReadingList;
  onClose: () => void;
};

const ReadingListForm: React.FC<ReadingListFormProps> = ({ list, onClose }) => {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReadingListFormValues>({
    defaultValues: {
      name: list?.name || "",
      description: list?.description || "",
      is_public: list?.is_public || false,
    },
  });

  const onSubmit = async (values: ReadingListFormValues) => {
    try {
      if (list) await updateReadingList(list._id, values);
      else await createReadingList(values);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-reading-lists"] }),
        queryClient.invalidateQueries({ queryKey: ["reading-list"] }),
      ]);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div>
        <FormControlLabel htmlFor="list-name">তালিকার নাম</FormControlLabel>
        <FormControl
          id="list-name"
          autoFocus
          aria-invalid={!!errors.name}
          {...register("name", {
            validate: (value) => !!value.trim() || "তালিকার নাম লিখুন।",
            maxLength: { value: 100, message: "নাম ১০০ অক্ষরের বেশি হবে না।" },
          })}
        />
        {errors.name && (
          <FormControlError>{errors.name.message}</FormControlError>
        )}
      </div>
      <div>
        <FormControlLabel htmlFor="list-description">
          বিবরণ (ঐচ্ছিক)
        </FormControlLabel>
        <FormControl
          as="textarea"
          id="list-description"
          className="h-20 py-2 md:h-20"
          aria-invalid={!!errors.description}
          {...register("description", {
            maxLength: {
              value: 500,
              message: "বিবরণ ৫০০ অক্ষরের বেশি হবে না।",
            },
          })}
        />
        {errors.description && (
          <FormControlError>{errors.description.message}</FormControlError>
        )}
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          className="accent-accent size-5 shrink-0"
          {...register("is_public")}
        />
        <span>সবার জন্য উন্মুক্ত: যে কেউ দেখতে ও অনুসরণ করতে পারবেন</span>
      </label>
      <div className="flex gap-2">
        <Button type="submit" isLoading={isSubmitting}>
          {list ? "সংরক্ষণ করুন" : "তালিকা তৈরি করুন"}
        </Button>
        <Button type="button" variant="outline" onClick={onClose}>
          বাতিল
        </Button>
      </div>
    </form>
  );
};

export default ReadingListForm;
