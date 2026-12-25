"use client";

import PageHeader from "@/components/partials/admin/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import useAlert from "@/hooks/ui/useAlert";
import {
  deleteNotification,
  fetchNotifications,
} from "@/services/admin-notification.service";
import type { TNotification } from "@/types/admin-notification.type";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState } from "react";
import { toast } from "react-toastify";
import NotificationComposerSection from "./_components/NotificationComposerSection";
import NotificationsDataTableSection from "./_components/NotificationsDataTableSection";

const NotificationsBroadcastPage = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("-created_at");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["broadcasts", { sort, search, page, limit }],
    queryFn: () =>
      fetchNotifications({
        // Notices the site sends by itself are kept in the same place.
        type: "announcement",
        page,
        limit,
        sort: sort || "-created_at",
        ...(search && { search }),
      }),
  });

  const delete_mutation = useMutation({
    mutationFn: (_id: string) => deleteNotification(_id),
    onSuccess: () => {
      toast.success("Message deleted");
      queryClient.invalidateQueries({ queryKey: ["broadcasts"] });
    },
    onError: (error: AxiosError<ErrorResponse>) => {
      toast.error(
        error.response?.data?.message || "The message could not be deleted",
      );
    },
  });

  const onDelete = async (notification: TNotification) => {
    const ok = await confirm({
      title: "Delete message",
      message: `“${notification.title}” will be removed from this list.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) {
      delete_mutation.mutate(notification._id);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader name="Broadcast" />

      <NotificationComposerSection />

      <Card>
        <CardHeader>
          <CardTitle>Sent messages</CardTitle>
        </CardHeader>
        <CardContent>
          <NotificationsDataTableSection
            data={data?.data || []}
            isLoading={isLoading}
            isError={isError}
            onDelete={onDelete}
            state={{
              total: data?.meta?.total || 0,
              page,
              setPage,
              limit,
              setLimit,
              search,
              setSearch,
              sort,
              setSort,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default NotificationsBroadcastPage;
