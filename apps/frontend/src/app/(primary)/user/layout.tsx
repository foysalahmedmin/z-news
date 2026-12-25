import AccountNav from "@/components/partials/AccountNav";
import type { Metadata } from "next";

// Signed-out visitors are sent to sign-in by src/proxy.ts.
export const metadata: Metadata = {
  title: "আমার অ্যাকাউন্ট",
  robots: { index: false },
};

const AccountLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="container py-6 md:py-10 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
      <AccountNav />
      <div className="max-w-3xl min-w-0">{children}</div>
    </div>
  );
};

export default AccountLayout;
