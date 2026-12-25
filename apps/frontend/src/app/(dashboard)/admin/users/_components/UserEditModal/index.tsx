"use client";

import CheckField from "@/components/partials/admin/CheckField";
import FormField from "@/components/partials/admin/FormField";
import FormModal from "@/components/partials/admin/FormModal";
import { FormControl } from "@/components/ui/FormControl";
import { updateUser } from "@/services/admin-user.service";
import type { TUser } from "@/types/admin-user.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type UserEditModalProps = {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  user?: TUser;
};

type UserFormValues = Parameters<typeof updateUser>[1];

const UserEditModal: React.FC<UserEditModalProps> = ({
  isOpen,
  setIsOpen,
  user,
}) => {
  const queryClient = useQueryClient();
  // The server changes nobody into or out of these two roles.
  const isAdmin = user?.role === "admin" || user?.role === "super-admin";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UserFormValues>();

  useEffect(() => {
    if (!isOpen || !user) return;
    reset({
      name: user.name,
      email: user.email,
      status: user.status || "in-progress",
      ...(!isAdmin && { role: user.role as UserFormValues["role"] }),
      is_verified: !!user.is_verified,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const { mutate, isPending } = useMutation({
    mutationFn: (values: UserFormValues) => updateUser(user!._id, values),
    onSuccess: () => {
      toast.success("User saved");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setIsOpen(false);
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The user could not be saved",
      );
    },
  });

  return (
    <FormModal
      title="Edit user"
      label="Save changes"
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      isPending={isPending}
      onSubmit={handleSubmit((values) => mutate(values))}
    >
      <FormField id="name" label="Name *" error={errors.name?.message}>
        <FormControl
          id="name"
          aria-invalid={!!errors.name}
          {...register("name", {
            required: "The user needs a name",
            minLength: { value: 2, message: "Use at least 2 characters" },
            maxLength: { value: 50, message: "Use at most 50 characters" },
          })}
        />
      </FormField>

      <FormField id="email" label="Email *" error={errors.email?.message}>
        <FormControl
          type="email"
          id="email"
          aria-invalid={!!errors.email}
          {...register("email", {
            required: "The user needs an email",
            pattern: { value: /^\S+@\S+\.\S+$/, message: "Check the address" },
          })}
        />
      </FormField>

      <div className="grid gap-4 md:grid-cols-2">
        {!isAdmin && (
          <FormField
            id="role"
            label="Role"
            helper="A new role signs the user out."
          >
            <FormControl as="select" id="role" {...register("role")}>
              <option value="user">User</option>
              <option value="subscriber">Subscriber</option>
              <option value="contributor">Contributor</option>
              <option value="author">Author</option>
              <option value="editor">Editor</option>
            </FormControl>
          </FormField>
        )}
        <FormField
          id="status"
          label="Account"
          helper="A blocked user cannot sign in."
        >
          <FormControl as="select" id="status" {...register("status")}>
            <option value="in-progress">Active</option>
            <option value="blocked">Blocked</option>
          </FormControl>
        </FormField>
      </div>

      <CheckField label="Email verified" field={register("is_verified")} />
    </FormModal>
  );
};

export default UserEditModal;
