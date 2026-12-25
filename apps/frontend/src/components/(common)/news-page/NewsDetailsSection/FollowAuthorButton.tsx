"use client";

import { Button } from "@/components/ui/Button";
import useUser from "@/hooks/states/useUser";
import {
  followAuthor,
  getMyProfile,
  unfollowAuthor,
} from "@/services/user-profile.service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserCheck, UserPlus } from "lucide-react";
import { toast } from "react-toastify";

const PROFILE_KEY = ["my-profile"];

/** Signed-in readers only; renders nothing for everyone else. */
const FollowAuthorButton: React.FC<{ authorId: string }> = ({ authorId }) => {
  const queryClient = useQueryClient();
  const { user } = useUser();

  const { data } = useQuery({
    queryKey: PROFILE_KEY,
    queryFn: getMyProfile,
    enabled: !!user?.isAuthenticated,
    retry: false,
  });
  const isFollowing = !!data?.data?.following_authors?.some(
    (author) => author._id === authorId,
  );

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      isFollowing ? unfollowAuthor(authorId) : followAuthor(authorId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PROFILE_KEY }),
    onError: () => toast.error("কাজটি করা যায়নি। আবার চেষ্টা করুন।"),
  });

  if (!data?.data) return null;

  return (
    <Button
      size="sm"
      variant="outline"
      aria-pressed={isFollowing}
      isLoading={isPending}
      onClick={() => mutate()}
    >
      {isFollowing ? (
        <UserCheck className="size-4" />
      ) : (
        <UserPlus className="size-4" />
      )}
      {isFollowing ? "অনুসরণ করছেন" : "অনুসরণ করুন"}
    </Button>
  );
};

export default FollowAuthorButton;
