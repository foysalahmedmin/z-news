import ReaderStats from "@/components/(common)/profile-page/ReaderStats";
import Avatar from "@/components/ui/Avatar";
import { getPublicProfile } from "@/services/user-profile.service";
import { CheckCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

type Props = {
  params: Promise<{ userId: string }>;
};

// Empty list = no profiles at build time, each one is rendered on first
// visit and then cached/revalidated (ISR) instead of rendered per request.
export const generateStaticParams = async () => [];

export const generateMetadata = async ({
  params,
}: Props): Promise<Metadata> => {
  const { data } = await getPublicProfile((await params).userId);
  if (!data?.user) return { title: "পাঠক পাওয়া যায়নি" };
  return {
    title: data.user.name,
    description: data.bio || `Z-News-এর পাঠক ${data.user.name}`,
  };
};

const CHIP = "rounded-md border px-3 py-1.5 text-sm";

const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="space-y-3">
    <h2 className="text-lg font-semibold">{title}</h2>
    {children}
  </section>
);

const ProfilePage = async ({ params }: Props) => {
  const { data: profile } = await getPublicProfile((await params).userId);
  if (!profile?.user) notFound();

  const { user, social_links } = profile;
  const badges = profile.badges.filter(({ badge_id }) => badge_id);
  // Older profiles may hold a bare handle instead of an address.
  const links = [
    { label: "ওয়েবসাইট", href: profile.website },
    { label: "ফেসবুক", href: social_links?.facebook },
    { label: "এক্স (টুইটার)", href: social_links?.twitter },
    { label: "লিংকডইন", href: social_links?.linkedin },
    { label: "ইনস্টাগ্রাম", href: social_links?.instagram },
  ].filter(({ href }) => href && /^https?:\/\//i.test(href));

  return (
    <div className="container py-6 md:py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="flex items-start gap-4 md:gap-6">
          <Avatar name={user.name} image={user.image} size={80} />
          <div className="min-w-0 flex-1 space-y-2">
            <h1 className="text-2xl font-bold break-words md:text-3xl">
              {user.name}
            </h1>
            <div className="text-muted-foreground meta-line text-sm">
              {profile.is_verified_reader && (
                <span className="flex items-center gap-1 text-green-700 dark:text-green-400">
                  <CheckCircle size={14} /> যাচাইকৃত পাঠক
                </span>
              )}
              {profile.is_premium && <span>প্রিমিয়াম সদস্য</span>}
              {profile.location && <span>{profile.location}</span>}
            </div>
            {profile.bio && <p className="break-words">{profile.bio}</p>}
            {!!links.length && (
              <ul className="flex flex-wrap gap-x-4 text-sm">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="inline-block py-2 underline underline-offset-4"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>

        <ReaderStats profile={profile} />

        {!!badges.length && (
          <Section title="অর্জন">
            <ul className="flex flex-wrap gap-2">
              {badges.map(({ badge_id }) => (
                <li
                  key={badge_id._id}
                  className={CHIP}
                  title={badge_id.description}
                >
                  {badge_id.name}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {!!profile.following_categories.length && (
          <Section title="পছন্দের বিভাগ">
            <ul className="flex flex-wrap gap-2">
              {profile.following_categories.map(({ _id, name, slug }) => (
                <li key={_id}>
                  <Link
                    href={`/category/${slug}`}
                    className={`${CHIP} hover:bg-muted block`}
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {!!profile.following_authors.length && (
          <Section title="যাঁদের অনুসরণ করেন">
            <ul className="grid sm:grid-cols-2 sm:gap-x-6">
              {profile.following_authors.map(({ _id, name, image }) => (
                <li key={_id}>
                  <Link
                    href={`/profile/${_id}`}
                    className="flex items-center gap-3 py-2 font-semibold hover:text-blue-900 dark:hover:text-blue-300"
                  >
                    <Avatar name={name} image={image} />
                    <span className="truncate">{name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {!!profile.following_topics.length && (
          <Section title="পছন্দের বিষয়">
            <p>{profile.following_topics.join(", ")}</p>
          </Section>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
