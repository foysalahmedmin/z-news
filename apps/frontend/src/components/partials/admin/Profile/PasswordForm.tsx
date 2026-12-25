"use client";

import { Button } from "@/components/ui/Button";
import {
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import PasswordInput from "@/components/ui/PasswordInput";
import { changePassword } from "@/services/auth.service";
import type { ChangePasswordPayload } from "@/types/auth.type";
import type { ErrorResponse } from "@/types/response.type";
import type { AxiosError } from "axios";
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

  const onSubmit = async (values: ChangePasswordPayload) => {
    try {
      await changePassword(values);
      reset();
      toast.success("Password changed");
    } catch (error) {
      const { response } = error as AxiosError<ErrorResponse>;
      if (response?.status === 403) {
        setError(
          "current_password",
          { message: "This is not your current password." },
          { shouldFocus: true },
        );
      } else {
        toast.error(
          response?.data?.message || "The password could not be changed",
        );
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div>
        <FormControlLabel htmlFor="current_password">
          Current password
        </FormControlLabel>
        <PasswordInput
          id="current_password"
          toggleLabel="Show password"
          autoComplete="current-password"
          aria-invalid={!!errors.current_password}
          {...register("current_password", {
            required: "Enter your current password.",
          })}
        />
        {errors.current_password && (
          <FormControlError>{errors.current_password.message}</FormControlError>
        )}
      </div>

      <div>
        <FormControlLabel htmlFor="new_password">New password</FormControlLabel>
        <PasswordInput
          id="new_password"
          toggleLabel="Show password"
          autoComplete="new-password"
          aria-invalid={!!errors.new_password}
          {...register("new_password", {
            required: "Enter a new password.",
            minLength: { value: 6, message: "Use at least 6 characters." },
            maxLength: { value: 72, message: "Use at most 72 characters." },
          })}
        />
        {errors.new_password && (
          <FormControlError>{errors.new_password.message}</FormControlError>
        )}
      </div>

      <Button type="submit" isLoading={isSubmitting}>
        Change password
      </Button>
      <p className="text-muted-foreground text-sm">
        You will be signed out on your other devices.
      </p>
    </form>
  );
};

export default PasswordForm;
