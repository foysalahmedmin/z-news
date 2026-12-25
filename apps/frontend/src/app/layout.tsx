import { ENV, SEO } from "@/config";
import AppProviders from "@/providers/AppProviders";
import type { Metadata } from "next";
import { Noto_Serif_Bengali } from "next/font/google";
import React from "react";
import "./globals.css";

const noto = Noto_Serif_Bengali({
  variable: "--font-noto-serif-bengali",
  subsets: ["bengali", "latin"],
});

export const metadata: Metadata = {
  // Resolves relative OG/canonical URLs (e.g. "/thumbnail.png") to absolute ones.
  metadataBase: new URL(ENV.app_url),
  title: { default: SEO.title, template: "%s - Z-News" },
  description: SEO.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" dir="ltr" suppressHydrationWarning>
      <head>
        {/* Applies the saved theme and direction (usePreference.tsx) before
            the first paint. Reading the cookie on the server instead would
            make every page dynamic. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var match = document.cookie.match(/(?:^|; )preference=([^;]*)/);
                  var saved = match ? JSON.parse(decodeURIComponent(match[1])) : {};
                  var isDark = saved.theme === "dark" ||
                    (saved.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
                  var root = document.documentElement;
                  root.classList.add(isDark ? "dark" : "light");
                  if (saved.direction) root.dir = saved.direction;
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className={`${noto.variable} antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
