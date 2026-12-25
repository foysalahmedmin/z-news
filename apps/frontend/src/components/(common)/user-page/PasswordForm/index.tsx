"use client";

import { NEW_PASSWORD_RULES } from "@/components/(auth)/rules";
import { Button } from "@/components/ui/Button";
import {
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import PasswordInput from "@/components/ui/PasswordInput";
import { changePassword } from "@/services/auth.service";
import type { ChangePasswordPayload } from "@/types/auth.type";
import { getErrorMessage } from "@/utils/getErrorMessage";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

const PasswordForm: React.FC = () => {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordPayload>();

  const onSubmit = async (data: ChangePasswordPayload) => {
    try {
      await changePassword(data);
      reset();
      toast.success("পাসওয়ার্ড বদলানো হয়েছে");
    } catch (error) {
      if (
        (error as { response?: { status?: number } }).response?.status === 403
      ) {
        setError(
          "current_password",
          { message: "বর্তমান পাসওয়ার্ড ঠিক নয়।" },
          { shouldFocus: true },
        );
      } else {
        toast.error(getErrorMessage(error));
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="max-w-md space-y-5"
    >
      <div>
        <FormControlLabel htmlFor="current_password">
          বর্তমান পাসওয়ার্ড
        </FormControlLabel>
        <PasswordInput
          id="current_password"
          autoComplete="current-password"
          aria-invalid={!!errors.current_password}
          {...register("current_password", {
            required: "বর্তমান পাসওয়ার্ড দিন।",
          })}
        />
        {errors.current_password && (
          <FormControlError>{errors.current_password.message}</FormControlError>
        )}
        <p className="text-muted-foreground mt-1 text-sm">
          মনে নেই, অথবা Google দিয়ে সাইন ইন করেন?{" "}
          <Link
            href="/auth/forgot-password"
            className="text-foreground inline-block py-1 underline underline-offset-4"
          >
            ইমেইলে লিংক নিন
          </Link>
        </p>
      </div>

      <div>
        <FormControlLabel htmlFor="new_password">
          নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
        </FormControlLabel>
        <PasswordInput
          id="new_password"
          autoComplete="new-password"
          aria-invalid={!!errors.new_password}
          {...register("new_password", NEW_PASSWORD_RULES)}
        />
        {errors.new_password && (
          <FormControlError>{errors.new_password.message}</FormControlError>
        )}
      </div>

      <Button type="submit" isLoading={isSubmitting}>
        পাসওয়ার্ড বদলান
      </Button>
      <p className="text-muted-foreground text-sm">
        পাসওয়ার্ড বদলালে অন্য সব ডিভাইস থেকে সাইন আউট হয়ে যাবে।
      </p>
    </form>
  );
};

export default PasswordForm;
