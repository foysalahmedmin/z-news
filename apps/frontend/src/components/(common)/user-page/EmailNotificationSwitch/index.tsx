"use client";

import { Switch } from "@/components/ui/Switch";
import { STAFF_ROLES } from "@/config";
import useUser from "@/hooks/states/useUser";
import {
  getMyProfile,
  updateNotificationPreferences,
} from "@/services/user-profile.service";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

/**
 * Staff only: the one e-mail the API sends on its own tells authors what
 * became of an article they submitted.
 */
const EmailNotificationSwitch: React.FC = () => {
  const queryClient = useQueryClient();
  const { user } = useUser();
  const { data } = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (email_notifications: boolean) =>
      updateNotificationPreferences({
        notification_preferences: { email_notifications },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["my-profile"] }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  if (!data?.data || !STAFF_ROLES.includes(user?.info?.role || "")) return null;

  return (
    <section className="space-y-4 border-t pt-8">
      <h2 className="text-lg font-semibold">ইমেইল</h2>
      <Switch
        label="জমা দেওয়া লেখার সিদ্ধান্ত ইমেইলে জানান"
        checked={
          data.data.notification_preferences?.email_notifications ?? true
        }
        disabled={isPending}
        onChange={mutate}
      />
    </section>
  );
};

export default EmailNotificationSwitch;
