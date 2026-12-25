"use client";

import Avatar from "@/components/ui/Avatar";
import { STAFF_ROLES } from "@/config";
import useUser from "@/hooks/states/useUser";
import useUnreadNotificationCount from "@/hooks/useUnreadNotificationCount";
import { cn } from "@/lib/utils";
import { getMyProfile } from "@/services/user-profile.service";
import { toBanglaNumber } from "@/utils/toBanglaNumber";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const HOME = { href: "/user", name: "আমার অ্যাকাউন্ট" };
const NOTIFICATIONS = "/user/notifications";
const LINKS = [
  HOME,
  { href: "/user/bookmarks", name: "সংরক্ষিত সংবাদ" },
  { href: "/user/reading-lists", name: "পাঠতালিকা" },
  { href: "/user/following", name: "অনুসরণ" },
  { href: NOTIFICATIONS, name: "বিজ্ঞপ্তি" },
  { href: "/user/profile", name: "প্রোফাইল" },
  { href: "/user/settings", name: "সেটিংস" },
];

const ROW =
  "hover:bg-muted flex min-h-12 w-full cursor-pointer items-center gap-3 border-b text-start lg:min-h-10 lg:rounded-md lg:border-0 lg:px-3";

/**
 * Desktop: a column beside every account page. Phones: the menu is the
 * account's front page, the other pages only get a link back to it.
 */
const AccountNav: React.FC = () => {
  const pathname = usePathname();
  const { user, clearUser } = useUser();
  const { count } = useUnreadNotificationCount();
  const { data: profile } = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
  });

  // The cookie answers at once, the profile knows the latest name.
  const info = { ...user?.info, ...profile?.data?.user };
  const isHome = pathname === HOME.href;
  const isStaff = STAFF_ROLES.includes(user?.info?.role || "");

  return (
    <aside className="lg:sticky lg:top-20 lg:self-start print:hidden">
      {!isHome && (
        <Link
          href={HOME.href}
          className="text-muted-foreground -mt-3 mb-1 -ml-1.5 inline-flex min-h-11 items-center gap-1 lg:hidden"
        >
          <ChevronLeft size={18} /> {HOME.name}
        </Link>
      )}

      <div className={cn("max-lg:mb-8", !isHome && "max-lg:hidden")}>
        <div className="flex h-12 items-center gap-3 lg:px-3">
          <Avatar name={info?.name} image={info?.image} size={48} />
          <div className="min-w-0">
            <p className="truncate text-lg leading-snug font-semibold lg:text-base">
              {info?.name}
            </p>
            <p className="text-muted-foreground truncate text-sm">
              {info?.email}
            </p>
          </div>
        </div>

        <nav aria-label="অ্যাকাউন্ট" className="mt-4">
          <ul>
            {LINKS.map(({ href, name }) => (
              <li
                key={href}
                className={cn(href === HOME.href && "max-lg:hidden")}
              >
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className={cn(
                    ROW,
                    "aria-[current]:bg-muted aria-[current]:font-semibold",
                  )}
                >
                  <span className="flex-1">{name}</span>
                  {href === NOTIFICATIONS && count > 0 && (
                    <span className="bg-primary text-primary-foreground min-w-6 rounded-full px-1.5 text-center text-sm">
                      {toBanglaNumber(count)}
                      <span className="sr-only">টি অপঠিত</span>
                    </span>
                  )}
                  <ChevronRight
                    size={18}
                    className="text-muted-foreground lg:hidden"
                  />
                </Link>
              </li>
            ))}
            {isStaff && (
              <li>
                <Link href="/admin" prefetch={false} className={ROW}>
                  <span className="flex-1">অ্যাডমিন প্যানেল</span>
                  <ChevronRight
                    size={18}
                    className="text-muted-foreground lg:hidden"
                  />
                </Link>
              </li>
            )}
            <li>
              <button
                type="button"
                onClick={() => clearUser("/")}
                className={ROW}
              >
                সাইন আউট
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </aside>
  );
};

export default AccountNav;
