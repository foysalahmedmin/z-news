"use client";

import GoogleSignIn from "@/components/(auth)/GoogleSignIn";
import { EMAIL_RULES, NEW_PASSWORD_RULES } from "@/components/(auth)/rules";
import { Button } from "@/components/ui/Button";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import PasswordInput from "@/components/ui/PasswordInput";
import PictureInput from "@/components/ui/PictureInput";
import useCompleteSignIn from "@/hooks/states/useCompleteSignIn";
import { signUp } from "@/services/auth.service";
import { getErrorMessage } from "@/utils/getErrorMessage";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type SignupFormValues = { name: string; email: string; password: string };

const SignupForm: React.FC = () => {
  const searchParams = useSearchParams();
  const completeSignIn = useCompleteSignIn();
  const [image, setImage] = useState<File>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>();

  const onSubmit = async (data: SignupFormValues) => {
    try {
      completeSignIn(await signUp({ ...data, image }));
    } catch (error) {
      toast.error(
        getErrorMessage(error, {
          409: "এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে।",
          503: "এখন ছবি রাখা যাচ্ছে না। পাতাটি রিফ্রেশ করে ছবি ছাড়া চেষ্টা করুন।",
        }),
      );
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-center text-2xl font-bold">নিবন্ধন করুন</h1>

      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="flex justify-center">
          <PictureInput label="প্রোফাইল ছবি (ঐচ্ছিক)" onChange={setImage} />
        </div>

        <div>
          <FormControlLabel htmlFor="name">নাম</FormControlLabel>
          <FormControl
            id="name"
            autoComplete="name"
            aria-invalid={!!errors.name}
            {...register("name", { required: "নাম লিখুন।" })}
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
          <FormControlLabel htmlFor="password">
            পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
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
          নিবন্ধন করুন
        </Button>
      </form>

      <GoogleSignIn />

      <p className="text-center text-sm">
        আগেই অ্যাকাউন্ট আছে?{" "}
        <Link
          href={`/auth/sign-in?${searchParams}`}
          className="inline-block py-2 font-semibold underline underline-offset-4"
        >
          সাইন ইন করুন
        </Link>
      </p>
    </div>
  );
};

export default SignupForm;
