import Logo from "@/components/partials/Logo";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "অ্যাকাউন্ট",
  description: "Z-News অ্যাকাউন্টে সাইন ইন করুন অথবা নতুন অ্যাকাউন্ট খুলুন।",
};

// No public-site Header/Footer and no dashboard chrome. The forms read search
// params (redirect, token), which needs the Suspense boundary.
const AuthLayout = ({ children }: { children: ReactNode }) => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-8">
    <Logo className="text-xl" />
    <div className="sm:bg-card w-full max-w-md sm:rounded-md sm:border sm:p-8">
      <Suspense fallback={<div className="h-96" />}>{children}</Suspense>
    </div>
  </main>
);

export default AuthLayout;
