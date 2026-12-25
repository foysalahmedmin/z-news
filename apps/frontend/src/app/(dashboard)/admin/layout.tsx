"use client";

import AdminHeader from "@/components/partials/admin/Header";
import AdminLoader from "@/components/partials/admin/Loader";
import AdminSettings from "@/components/partials/admin/Setting";
import AdminSidebar from "@/components/partials/admin/Sidebar";
import usePreference from "@/hooks/states/usePreference";
import { useSidebar } from "@/hooks/ui/useSidebar";
import { cn } from "@/lib/utils";
import React, { Suspense } from "react";

// The chrome around every `/admin/*` page. Access is checked in src/proxy.ts.
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { preference } = usePreference();
  const { isMobileOpen, toggleMobile, closeMobile } = useSidebar();

  const isCompact = preference.sidebar === "compact";

  return (
    <div className="bg-background flex h-screen w-screen overflow-hidden">
      {/* Mobile Overlay */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden",
          isMobileOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        )}
        onClick={closeMobile}
        aria-hidden="true"
      />

      {/* Sidebar Container */}
      <div className="relative z-50 lg:z-0">
        <aside
          className={cn(
            "group/sidebar bg-card text-card-foreground fixed start-0 top-0 bottom-0 h-full border-r shadow-lg",
            "transform transition-transform duration-300 ease-in-out",
            "w-full max-w-80 lg:relative lg:translate-x-0 lg:shadow-none",
            // Desktop compact behavior
            "lg:w-80 lg:transition-[width] lg:duration-300",
            {
              "lg:w-20 lg:hover:w-80": isCompact,
              "lg:hover:shadow-xl": isCompact,
            },
            // Mobile behavior
            {
              "-translate-x-full": !isMobileOpen,
              "translate-x-0": isMobileOpen,
            },
            {
              dark: preference.theme === "semi-dark",
            },
          )}
        >
          <AdminSidebar onClose={closeMobile} />
        </aside>
      </div>

      {/* Main Content Area */}
      <div className="bg-background flex min-w-0 flex-1 flex-col">
        <AdminHeader
          isMobileOpen={isMobileOpen}
          onToggleMobile={toggleMobile}
          className="flex-shrink-0"
        />

        <main className="flex-1 overflow-y-auto">
          <div className="min-h-full w-full px-4 py-6 lg:px-6">
            <Suspense fallback={<AdminLoader />}>{children}</Suspense>
          </div>
        </main>
      </div>

      {/* Settings Drawer */}
      <AdminSettings />
    </div>
  );
}
