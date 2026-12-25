"use client";

import { Button } from "@/components/ui/Button";
import {
  FormControl,
  FormControlError,
  FormControlLabel,
} from "@/components/ui/FormControl";
import LoadError from "@/components/ui/LoadError";
import PictureInput from "@/components/ui/PictureInput";
import useUser from "@/hooks/states/useUser";
import { updateSelf } from "@/services/admin-user.service";
import { getMyProfile, updateMyProfile } from "@/services/user-profile.service";
import type { TUserProfile } from "@/types/user-profile.type";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { userImageUrl } from "@/utils/userImageUrl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";

type ProfileFormValues = {
  name: string;
  bio: string;
  location: string;
  website: string;
  social_links: Record<
    "facebook" | "twitter" | "linkedin" | "instagram",
    string
  >;
};

// The same limits as the backend's user.validator.ts and
// user-profile.validator.ts.
const tooLong = (value: number, message: string) => ({
  maxLength: { value, message },
});
const LINK_RULES = {
  pattern: {
    value: /^https?:\/\/\S+$/i,
    message: "পুরো ঠিকানা দিন, শুরুতে https:// সহ।",
  },
  ...tooLong(200, "ঠিকানা ২০০ অক্ষরের বেশি হবে না।"),
};

const LINKS = [
  { name: "website", label: "ওয়েবসাইট" },
  { name: "social_links.facebook", label: "ফেসবুক" },
  { name: "social_links.twitter", label: "এক্স (টুইটার)" },
  { name: "social_links.linkedin", label: "লিংকডইন" },
  { name: "social_links.instagram", label: "ইনস্টাগ্রাম" },
] as const;

const Form: React.FC<{ profile: TUserProfile }> = ({ profile }) => {
  const { user: account, social_links } = profile;
  const queryClient = useQueryClient();
  const { user, setUser } = useUser();
  const [image, setImage] = useState<File>();
  const { register, handleSubmit, getFieldState, formState } =
    useForm<ProfileFormValues>({
      defaultValues: {
        name: account.name,
        bio: profile.bio || "",
        location: profile.location || "",
        website: profile.website || "",
        social_links: {
          facebook: social_links?.facebook || "",
          twitter: social_links?.twitter || "",
          linkedin: social_links?.linkedin || "",
          instagram: social_links?.instagram || "",
        },
      },
    });
  const { errors, isSubmitting } = formState;

  const onSubmit = async ({ name, ...details }: ProfileFormValues) => {
    try {
      if (image || name !== account.name) {
        const { data } = await updateSelf({ name, image });
        const changes = { name: data?.name, image: data?.image };
        setUser({
          ...user,
          ...changes,
          info: { ...user?.info, ...changes },
        });
        setImage(undefined);
      }
      await updateMyProfile(details);
      await queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      toast.success("প্রোফাইল সংরক্ষণ করা হয়েছে");
    } catch (error) {
      toast.error(
        getErrorMessage(error, {
          503: "এখন ছবি রাখা যাচ্ছে না। পাতাটি রিফ্রেশ করে ছবি ছাড়া চেষ্টা করুন।",
        }),
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <PictureInput
        label="প্রোফাইল ছবি বদলান"
        current={userImageUrl(account.image)}
        onChange={setImage}
      />

      <div>
        <FormControlLabel htmlFor="name">নাম</FormControlLabel>
        <FormControl
          id="name"
          autoComplete="name"
          aria-invalid={!!errors.name}
          {...register("name", {
            required: "নাম লিখুন।",
            minLength: { value: 2, message: "নাম কমপক্ষে ২ অক্ষরের হতে হবে।" },
            ...tooLong(50, "নাম ৫০ অক্ষরের বেশি হবে না।"),
          })}
        />
        {errors.name && (
          <FormControlError>{errors.name.message}</FormControlError>
        )}
      </div>

      <div>
        <FormControlLabel htmlFor="bio">নিজের সম্পর্কে</FormControlLabel>
        <FormControl
          as="textarea"
          id="bio"
          className="h-28 py-2 md:h-28"
          aria-invalid={!!errors.bio}
          {...register("bio", tooLong(500, "৫০০ অক্ষরের মধ্যে লিখুন।"))}
        />
        {errors.bio && (
          <FormControlError>{errors.bio.message}</FormControlError>
        )}
      </div>

      <div>
        <FormControlLabel htmlFor="location">ঠিকানা</FormControlLabel>
        <FormControl
          id="location"
          placeholder="ঢাকা, বাংলাদেশ"
          aria-invalid={!!errors.location}
          {...register("location", tooLong(100, "১০০ অক্ষরের মধ্যে লিখুন।"))}
        />
        {errors.location && (
          <FormControlError>{errors.location.message}</FormControlError>
        )}
      </div>

      <fieldset className="grid gap-5 border-t pt-5 md:grid-cols-2">
        <legend className="sr-only">লিংক</legend>
        {LINKS.map(({ name, label }) => {
          const { error } = getFieldState(name, formState);
          return (
            <div key={name}>
              <FormControlLabel htmlFor={name}>{label}</FormControlLabel>
              <FormControl
                id={name}
                type="url"
                placeholder="https://"
                aria-invalid={!!error}
                {...register(name, LINK_RULES)}
              />
              {error && <FormControlError>{error.message}</FormControlError>}
            </div>
          );
        })}
      </fieldset>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button
          type="submit"
          size="lg"
          className="max-sm:w-full"
          isLoading={isSubmitting}
        >
          সংরক্ষণ করুন
        </Button>
        <Link
          href={`/profile/${account._id}`}
          className="py-2 text-sm underline underline-offset-4"
        >
          অন্যরা যেভাবে দেখবেন
        </Link>
      </div>
    </form>
  );
};

const ProfileForm: React.FC = () => {
  const { data, isPending, refetch } = useQuery({
    queryKey: ["my-profile"],
    queryFn: getMyProfile,
  });

  if (isPending) {
    return (
      <div aria-hidden className="animate-pulse space-y-5">
        <div className="bg-muted size-24 rounded-full" />
        <div className="bg-muted h-11 rounded-md" />
        <div className="bg-muted h-28 rounded-md" />
        <div className="bg-muted h-11 rounded-md" />
      </div>
    );
  }
  return data?.data ? (
    <Form profile={data.data} />
  ) : (
    <LoadError onRetry={refetch} />
  );
};

export default ProfileForm;
