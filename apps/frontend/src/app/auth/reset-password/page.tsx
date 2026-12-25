"use client";

import { NEW_PASSWORD_RULES } from "@/components/(auth)/rules";
import { Button } from "@/components/ui/Button";
import {
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import PasswordInput from "@/components/ui/PasswordInput";
import { resetPassword } from "@/services/auth.service";
import type { ResetPasswordPayload } from "@/types/auth.type";
import { getErrorMessage } from "@/utils/getErrorMessage";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

const INVALID_LINK = "লিংকটির মেয়াদ শেষ বা এটি ঠিক নয়। নতুন লিংক নিন।";

const ResetPasswordPage = () => {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordPayload>();

  const onSubmit = async (data: ResetPasswordPayload) => {
    try {
      await resetPassword(data, token!);
      toast.success("পাসওয়ার্ড বদলানো হয়েছে। এখন সাইন ইন করুন।");
      router.push("/auth/sign-in");
    } catch (error) {
      toast.error(
        getErrorMessage(error, {
          401: INVALID_LINK,
          403: INVALID_LINK,
          404: INVALID_LINK,
        }),
      );
    }
  };

  return (
    <div className="space-y-5 text-center">
      <h1 className="text-2xl font-bold">নতুন পাসওয়ার্ড দিন</h1>

      {token ? (
        <form
          className="space-y-5 text-start"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <div>
            <FormControlLabel htmlFor="password">
              নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
            </FormControlLabel>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              {...register("password", NEW_PASSWORD_RULES)}
            />
            {errors.password && (
              <FormControlError>{errors.password.message}</FormControlError>
            )}
          </div>
          <Button
            type="submit"
            size="lg"
            className="w-full"
            isLoading={isSubmitting}
          >
            পাসওয়ার্ড বদলান
          </Button>
        </form>
      ) : (
        <p>{INVALID_LINK}</p>
      )}

      <Link
        href="/auth/forgot-password"
        className="inline-block py-2 text-sm font-semibold underline underline-offset-4"
      >
        নতুন লিংক নিন
      </Link>
    </div>
  );
};

export default ResetPasswordPage;
