"use client";

import GoogleSignIn from "@/components/(auth)/GoogleSignIn";
import { EMAIL_RULES } from "@/components/(auth)/rules";
import { Button } from "@/components/ui/Button";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import PasswordInput from "@/components/ui/PasswordInput";
import useCompleteSignIn from "@/hooks/states/useCompleteSignIn";
import { signIn } from "@/services/auth.service";
import type { SignInPayload } from "@/types/auth.type";
import { getErrorMessage } from "@/utils/getErrorMessage";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

// One message for every refusal, so the form doesn't reveal who has an account.
const REFUSED = "ইমেইল বা পাসওয়ার্ড ঠিক নয়, অথবা অ্যাকাউন্টটি বন্ধ আছে।";

const SigninForm: React.FC = () => {
  const searchParams = useSearchParams();
  const completeSignIn = useCompleteSignIn();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInPayload>();

  const onSubmit = async (data: SignInPayload) => {
    try {
      completeSignIn(await signIn(data));
    } catch (error) {
      toast.error(
        getErrorMessage(error, { 400: REFUSED, 403: REFUSED, 404: REFUSED }),
      );
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-center text-2xl font-bold">সাইন ইন করুন</h1>

      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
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
          <FormControlLabel htmlFor="password">পাসওয়ার্ড</FormControlLabel>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...register("password", { required: "পাসওয়ার্ড দিন।" })}
          />
          {errors.password && (
            <FormControlError>{errors.password.message}</FormControlError>
          )}
          <Link
            href="/auth/forgot-password"
            className="mt-1 ml-auto block w-fit py-2 text-sm hover:underline"
          >
            পাসওয়ার্ড ভুলে গেছেন?
          </Link>
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          isLoading={isSubmitting}
        >
          সাইন ইন করুন
        </Button>
      </form>

      <GoogleSignIn />

      <p className="text-center text-sm">
        অ্যাকাউন্ট নেই?{" "}
        <Link
          href={`/auth/sign-up?${searchParams}`}
          className="inline-block py-2 font-semibold underline underline-offset-4"
        >
          নিবন্ধন করুন
        </Link>
      </p>
    </div>
  );
};

export default SigninForm;
