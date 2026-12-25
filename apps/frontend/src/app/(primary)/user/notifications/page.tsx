import NotificationsSection from "@/components/(common)/user-page/NotificationsSection";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "বিজ্ঞপ্তি" };

const NotificationsPage = () => (
  <>
    <h1 className="mb-6 text-2xl font-bold md:text-3xl">বিজ্ঞপ্তি</h1>
    <NotificationsSection />
  </>
);

export default NotificationsPage;
