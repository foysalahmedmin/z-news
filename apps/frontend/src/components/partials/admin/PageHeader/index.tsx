"use client";

import type { TBreadcrumbs } from "@/components/ui/Breadcrumb";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import useAdminMenu from "../hooks/useAdminMenu";

// The title and trail come from the sidebar menu unless the page gives its own.
type PageHeaderProps = {
  className?: string;
  name?: string;
  description?: string;
  breadcrumbs?: TBreadcrumbs;
  slot?: ReactNode;
};

const PageHeader = ({
  className,
  name: nameProp,
  description: descriptionProp,
  breadcrumbs,
  slot,
}: PageHeaderProps) => {
  const pathname = usePathname();
  const { breadcrumbsMap } = useAdminMenu();

  const items: TBreadcrumbs = breadcrumbs || breadcrumbsMap[pathname] || [];
  const name = nameProp || items[items.length - 1]?.name || "";
  const description =
    descriptionProp || items[items.length - 1]?.description || "";

  return (
    <header className={cn("flex flex-col gap-2", className)}>
      {/* A single crumb would only repeat the title. */}
      {items.length > 1 && <Breadcrumb items={items} />}

      {/* Name Description & Slot */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-foreground text-2xl font-semibold">{name}</h1>
          {description && (
            <p className="text-muted-foreground mt-1 text-sm">{description}</p>
          )}
        </div>

        {/* Right Slot */}
        {slot && (
          <div className="flex flex-wrap items-center gap-2">{slot}</div>
        )}
      </div>
    </header>
  );
};

export default PageHeader;
