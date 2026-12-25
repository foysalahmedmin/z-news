"use client";

import { EMAIL_RULES } from "@/components/(auth)/rules";
import { Button } from "@/components/ui/Button";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { submitContact } from "@/services/contact.service";
import type { TContactPayload } from "@/types/contact.type";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useForm } from "react-hook-form";

// The same limits as the backend's contact.validator.ts.
const RULES = {
  name: {
    required: "নাম লিখুন।",
    maxLength: { value: 100, message: "নাম ১০০ অক্ষরের বেশি হবে না।" },
  },
  message: {
    required: "বার্তা লিখুন।",
    maxLength: { value: 5000, message: "বার্তা ৫০০০ অক্ষরের বেশি হবে না।" },
  },
};

const ContactForm: React.FC = () => {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<TContactPayload>();

  const onSubmit = async (data: TContactPayload) => {
    try {
      await submitContact(data);
      reset(undefined, { keepIsSubmitSuccessful: true });
    } catch (error) {
      setError("root", {
        message: getErrorMessage(error, {
          503: "বার্তাটি পাঠানো যায়নি। সরাসরি news@z-news.com ঠিকানায় ইমেইল করুন।",
        }),
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div>
        <FormControlLabel htmlFor="name">নাম</FormControlLabel>
        <FormControl
          id="name"
          autoComplete="name"
          aria-invalid={!!errors.name}
          {...register("name", RULES.name)}
        />
        {errors.name && (
          <FormControlError>{errors.name.message}</FormControlError>
        )}
      </div>

      <div>
        <FormControlLabel htmlFor="email">ইমেইল</FormControlLabel>
        <FormControl
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          {...register("email", EMAIL_RULES)}
        />
        {errors.email && (
          <FormControlError>{errors.email.message}</FormControlError>
        )}
      </div>

      <div>
        <FormControlLabel htmlFor="message">বার্তা</FormControlLabel>
        <FormControl
          as="textarea"
          id="message"
          className="h-40 py-2 md:h-40"
          aria-invalid={!!errors.message}
          {...register("message", RULES.message)}
        />
        {errors.message && (
          <FormControlError>{errors.message.message}</FormControlError>
        )}
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full md:w-auto md:px-8"
        isLoading={isSubmitting}
      >
        পাঠান
      </Button>

      {errors.root && (
        <FormControlError>{errors.root.message}</FormControlError>
      )}
      {isSubmitSuccessful && !errors.root && (
        <p role="status" className="text-green-700 dark:text-green-400">
          ধন্যবাদ, আপনার বার্তা আমরা পেয়েছি।
        </p>
      )}
    </form>
  );
};

export default ContactForm;
