import { ChevronRight } from "lucide-react";
import Link from "next/link";

export type TBreadcrumbs = {
  index: number;
  name: string;
  description?: string;
  icon?: string;
  path?: string;
}[];

const Breadcrumb = ({ items }: { items: TBreadcrumbs }) => {
  if (!items.length) return null;

  return (
    <nav aria-label="Breadcrumb">
      <ol className="text-muted-foreground flex min-w-0 items-center gap-1 text-sm">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;

          return (
            <li
              key={item.index}
              className={isLast ? "min-w-0 truncate" : "flex shrink-0 gap-1"}
            >
              {isLast ? (
                <span aria-current="page">{item.name}</span>
              ) : (
                <>
                  {item.path ? (
                    <Link
                      href={item.path}
                      className="hover:text-foreground -my-2 py-2 hover:underline"
                    >
                      {item.name}
                    </Link>
                  ) : (
                    item.name
                  )}
                  <ChevronRight
                    aria-hidden
                    className="size-4 self-center rtl:rotate-180"
                  />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
