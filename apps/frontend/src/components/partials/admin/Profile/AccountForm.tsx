"use client";

import { Button } from "@/components/ui/Button";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import PictureInput from "@/components/ui/PictureInput";
import useUser from "@/hooks/states/useUser";
import { updateSelf } from "@/services/admin-user.service";
import type { TUser } from "@/types/admin-user.type";
import type { ErrorResponse } from "@/types/response.type";
import { userImageUrl } from "@/utils/userImageUrl";
import { useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

const AccountForm: React.FC<{ account: TUser }> = ({ account }) => {
  const queryClient = useQueryClient();
  const { user, setUser } = useUser();
  const [image, setImage] = useState<File>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: account.name, email: account.email } });

  const onSubmit = async (values: { name: string; email: string }) => {
    try {
      const { data } = await updateSelf({ ...values, image });
      const changes = {
        name: data?.name,
        email: data?.email,
        image: data?.image,
      };
      // The header shows the name and picture from here.
      setUser({ ...user, ...changes, info: { ...user?.info, ...changes } });
      setImage(undefined);
      await queryClient.invalidateQueries({ queryKey: ["user", "self"] });
      toast.success("Profile saved");
    } catch (error) {
      toast.error(
        (error as AxiosError<ErrorResponse>).response?.data?.message ||
          "The profile could not be saved",
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <PictureInput
        label="Change picture"
        current={userImageUrl(account.image)}
        onChange={setImage}
      />

      <div>
        <FormControlLabel htmlFor="name">Name</FormControlLabel>
        <FormControl
          id="name"
          autoComplete="name"
          aria-invalid={!!errors.name}
          {...register("name", {
            required: "Enter your name.",
            minLength: { value: 2, message: "Use at least 2 characters." },
            maxLength: { value: 50, message: "Use at most 50 characters." },
          })}
        />
        {errors.name && (
          <FormControlError>{errors.name.message}</FormControlError>
        )}
      </div>

      <div>
        <FormControlLabel htmlFor="email">Email</FormControlLabel>
        <FormControl
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          {...register("email", {
            required: "Enter your email.",
            pattern: { value: /^\S+@\S+\.\S+$/, message: "Check the email." },
          })}
        />
        {errors.email && (
          <FormControlError>{errors.email.message}</FormControlError>
        )}
      </div>

      <Button type="submit" isLoading={isSubmitting}>
        Save
      </Button>
    </form>
  );
};

export default AccountForm;
