import FollowingSection from "@/components/(common)/user-page/FollowingSection";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "অনুসরণ" };

const FollowingPage = () => (
  <>
    <h1 className="mb-6 text-2xl font-bold md:text-3xl">অনুসরণ</h1>
    <FollowingSection />
  </>
);

export default FollowingPage;
