"use client";

import FilterTabs from "@/components/partials/admin/FilterTabs";
import ListCard, { ListRow } from "@/components/partials/admin/ListCard";
import PageHeader from "@/components/partials/admin/PageHeader";
import { Button } from "@/components/ui/Button";
import useAlert from "@/hooks/ui/useAlert";
import useUnreadNotificationCount from "@/hooks/useUnreadNotificationCount";
import { cn, formatTimeAgo } from "@/lib/utils";
import {
  deleteNotificationRecipientBySelf,
  fetchNotificationRecipientsBySelf,
  readAllNotificationRecipientBySelf,
  updateNotificationRecipientBySelf,
} from "@/services/notification-recipient.service";
import type { TNotificationRecipient } from "@/types/notification-recipient";
import type { ErrorResponse } from "@/types/response.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { CheckCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

type TFilter = "all" | "unread" | "read";

const NotificationsView: React.FC = () => {
  const queryClient = useQueryClient();
  const confirm = useAlert();
  const { count: unread } = useUnreadNotificationCount();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filter, setFilter] = useState<TFilter>("all");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["notifications", { page, limit, filter }],
    queryFn: () =>
      fetchNotificationRecipientsBySelf({
        page,
        limit,
        ...(filter !== "all" && { is_read: filter === "read" }),
      }),
  });

  const { mutate: run, isPending } = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-count"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-recent"] });
    },
    onError: (error: AxiosError<ErrorResponse>) =>
      toast.error(
        error.response?.data?.message || "That did not work. Try again.",
      ),
  });

  const handleDelete = async (item: TNotificationRecipient) => {
    const ok = await confirm({
      title: "Delete notification",
      message: `“${item.notification?.title}” will be removed from your list.`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (ok) run(() => deleteNotificationRecipientBySelf(item._id));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        slot={
          <Button
            variant="outline"
            size="sm"
            disabled={unread === 0 || isPending}
            onClick={() => run(readAllNotificationRecipientBySelf)}
          >
            <CheckCheck className="size-4" />
            Mark all as read
          </Button>
        }
      />

      <ListCard
        header={
          <FilterTabs
            label="Notifications to show"
            options={[
              ["all", "All"],
              ["unread", unread > 0 ? `Unread (${unread})` : "Unread"],
              ["read", "Read"],
            ]}
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setPage(1);
            }}
          />
        }
        items={data?.data as TNotificationRecipient[] | undefined}
        isLoading={isLoading}
        isError={isError}
        empty={
          filter === "unread" ? "You are all caught up." : "No notifications."
        }
        paging={{
          total: Number(data?.meta?.total || 0),
          page,
          limit,
          setPage,
          setLimit,
        }}
        renderItem={(item) => (
          <ListRow
            key={item._id}
            isInline={item.is_read}
            actions={
              <>
                {!item.is_read && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-border"
                    onClick={() =>
                      run(() =>
                        updateNotificationRecipientBySelf(item._id, {
                          is_read: true,
                        }),
                      )
                    }
                  >
                    Mark as read
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  shape="icon"
                  className="danger border-border"
                  aria-label="Delete"
                  title="Delete"
                  onClick={() => handleDelete(item)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </>
            }
          >
            <p
              className={cn(
                "break-words",
                item.is_read ? "text-muted-foreground" : "font-semibold",
              )}
            >
              {!item.is_read && (
                <span className="bg-accent me-2 inline-block size-2 rounded-full align-middle">
                  <span className="sr-only">Unread: </span>
                </span>
              )}
              {item.notification?.title}
            </p>
            <p className="text-muted-foreground leading-relaxed break-words">
              {item.notification?.message}
            </p>
            <p className="text-muted-foreground text-xs">
              {formatTimeAgo(item.created_at)}
            </p>
          </ListRow>
        )}
      />
    </div>
  );
};

export default NotificationsView;
