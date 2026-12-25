import ProfileForm from "@/components/(common)/user-page/ProfileForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "প্রোফাইল" };

const ProfilePage = () => (
  <>
    <h1 className="mb-6 text-2xl font-bold md:text-3xl">প্রোফাইল</h1>
    <ProfileForm />
  </>
);

export default ProfilePage;
