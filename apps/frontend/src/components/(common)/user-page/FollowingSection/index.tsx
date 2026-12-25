"use client";

import RowsSkeleton from "@/components/skeletons/cards-skeleton/RowsSkeleton";
import Avatar from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import LoadError from "@/components/ui/LoadError";
import {
  getMyProfile,
  unfollowAuthor,
  unfollowCategory,
  unfollowTopic,
} from "@/services/user-profile.service";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { toast } from "react-toastify";

const FollowingSection: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
  });

  const { mutate: run, isPending: isSaving } = useMutation({
    mutationFn: (action: () => Promise<unknown>) => action(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["my-profile"] }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  if (isPending) return <RowsSkeleton />;
  if (isError) return <LoadError onRetry={refetch} />;

  const profile = data.data;
  const groups = [
    {
      title: "লেখক",
      items: (profile?.following_authors || []).map((author) => ({
        key: author._id,
        name: author.name,
        href: `/profile/${author._id}`,
        picture: <Avatar name={author.name} image={author.image} />,
        unfollow: () => unfollowAuthor(author._id),
      })),
    },
    {
      title: "বিভাগ",
      items: (profile?.following_categories || []).map((category) => ({
        key: category._id,
        name: category.name,
        href: `/category/${category.slug}`,
        picture: null,
        unfollow: () => unfollowCategory(category._id),
      })),
    },
    {
      title: "বিষয়",
      items: (profile?.following_topics || []).map((topic) => ({
        key: topic,
        name: topic,
        href: `/search?search=${encodeURIComponent(topic)}`,
        picture: null,
        unfollow: () => unfollowTopic(topic),
      })),
    },
  ].filter(({ items }) => items.length);

  if (!groups.length) {
    return (
      <p className="text-muted-foreground">
        এখনো কাউকে অনুসরণ করছেন না। সংবাদের পাতায় লেখকের নামের পাশে “অনুসরণ
        করুন” বোতামে চাপ দিন।
      </p>
    );
  }

  return (
    <div className="space-y-8">
      {groups.map(({ title, items }) => (
        <section key={title}>
          <h2 className="mb-2 text-lg font-semibold">{title}</h2>
          <ul className="divide-y">
            {items.map(({ key, name, href, picture, unfollow }) => (
              <li key={key} className="flex items-center gap-3 py-2">
                <Link
                  href={href}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 font-semibold hover:text-blue-900 dark:hover:text-blue-300"
                >
                  {picture}
                  <span className="truncate">{name}</span>
                </Link>
                <Button
                  variant="outline"
                  className="foreground border-input"
                  disabled={isSaving}
                  aria-label={`${name}: অনুসরণ বন্ধ করুন`}
                  onClick={() => run(unfollow)}
                >
                  অনুসরণ বন্ধ করুন
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};

export default FollowingSection;
