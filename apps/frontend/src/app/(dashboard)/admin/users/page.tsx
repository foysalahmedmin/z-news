"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import useAlert from "@/hooks/ui/useAlert";
import { deleteUser, fetchUsers } from "@/services/admin-user.service";
import type { TUser } from "@/types/admin-user.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState } from "react";
import { toast } from "react-toastify";
import UserEditModal from "./_components/UserEditModal";
import UsersDataTableSection from "./_components/UsersDataTableSection";
import UsersStatisticsSection from "./_components/UsersStatisticsSection";

const UsersPage = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<TUser>();

  const openForm = (user: TUser) => {
    setEditing(user);
    setIsFormOpen(true);
  };

  const delete_mutation = useMutation({
    mutationFn: (_id: string) => deleteUser(_id),
    onSuccess: (data) => {
      toast.success("User moved to the recycle bin");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(error.response?.data?.message || "Failed to delete User");
      console.error("Delete User Error:", error);
    },
  });

  const onDelete = async (user: TUser) => {
    const ok = await confirm({
      title: "Delete user",
      message: `“${user.name}” will be moved to the recycle bin.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) {
      delete_mutation.mutate(user._id);
    }
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["users"],
    // shortcut: the table pages client-side over the first 100 users (API max
    // per page); move to server-side paging when there are more.
    queryFn: () => fetchUsers({ sort: "sequence", limit: 100 }),
  });

  return (
    <div className="space-y-6">
      <PageHeader name="Users" />
      <UsersStatisticsSection data={data?.data || []} />
      <Card>
        <CardContent>
          <UsersDataTableSection
            data={data?.data || []}
            isLoading={isLoading}
            isError={isError}
            onEdit={openForm}
            onDelete={onDelete}
          />
        </CardContent>
      </Card>
      <UserEditModal
        isOpen={isFormOpen}
        setIsOpen={setIsFormOpen}
        user={editing}
      />
    </div>
  );
};

export default UsersPage;
