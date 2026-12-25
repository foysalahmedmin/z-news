import EmailNotificationSwitch from "@/components/(common)/user-page/EmailNotificationSwitch";
import PasswordForm from "@/components/(common)/user-page/PasswordForm";
import ThemeSwitch from "@/components/ui/ThemeSwitch";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "সেটিংস" };

const SettingsPage = () => (
  <div className="space-y-8">
    <h1 className="text-2xl font-bold md:text-3xl">সেটিংস</h1>
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">থিম</h2>
      <ThemeSwitch className="max-w-md" />
    </section>
    <section className="space-y-4 border-t pt-8">
      <h2 className="text-lg font-semibold">পাসওয়ার্ড</h2>
      <PasswordForm />
    </section>
    <EmailNotificationSwitch />
  </div>
);

export default SettingsPage;
