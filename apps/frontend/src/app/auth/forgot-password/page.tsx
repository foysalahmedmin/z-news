"use client";

import { EMAIL_RULES } from "@/components/(auth)/rules";
import { Button } from "@/components/ui/Button";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import { forgetPassword } from "@/services/auth.service";
import type { ForgetPasswordPayload } from "@/types/auth.type";
import { getErrorMessage } from "@/utils/getErrorMessage";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

const ForgotPasswordPage = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<ForgetPasswordPayload>();

  const onSubmit = async (data: ForgetPasswordPayload) => {
    try {
      await forgetPassword(data);
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error; // keeps the form open
    }
  };

  return (
    <div className="space-y-5 text-center">
      <h1 className="text-2xl font-bold">পাসওয়ার্ড ভুলে গেছেন?</h1>

      {isSubmitSuccessful ? (
        // The same answer whether or not the address has an account.
        <p role="status">
          এই ইমেইলে অ্যাকাউন্ট থাকলে নতুন পাসওয়ার্ড দেওয়ার লিংক পাঠানো হয়েছে।
          ইনবক্স দেখুন, না পেলে স্প্যাম ফোল্ডারও দেখুন।
        </p>
      ) : (
        <>
          <p className="text-muted-foreground">
            অ্যাকাউন্টের ইমেইল দিন, নতুন পাসওয়ার্ড দেওয়ার লিংক পাঠানো হবে।
          </p>
          <form
            className="space-y-5 text-start"
            onSubmit={(e) => handleSubmit(onSubmit)(e).catch(() => {})}
            noValidate
          >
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
            <Button
              type="submit"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
            >
              লিংক পাঠান
            </Button>
          </form>
        </>
      )}

      <Link
        href="/auth/sign-in"
        className="inline-block py-2 text-sm font-semibold underline underline-offset-4"
      >
        সাইন ইন পাতায় ফিরুন
      </Link>
    </div>
  );
};

export default ForgotPasswordPage;
