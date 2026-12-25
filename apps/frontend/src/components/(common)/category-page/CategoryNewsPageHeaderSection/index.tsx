import { ActiveLink } from "@/components/ui/ActiveLink";
import Icon from "@/components/ui/Icon";
import { TCategory } from "@/types/category.type";
import React from "react";

type CategoryNewsPageHeaderSectionProps = {
  category?: Partial<TCategory>;
};
const CategoryNewsPageHeaderSection: React.FC<
  CategoryNewsPageHeaderSectionProps
> = ({ category }) => {
  return (
    <section>
      <div className="bg-muted shadow">
        <div className="space-y-2 py-4 md:space-y-4 md:py-6">
          <div className="container flex items-center gap-2 md:gap-4">
            {category?.icon && (
              <Icon className="size-7 md:size-10" name={category.icon} />
            )}
            <h1 className="text-2xl font-bold md:text-3xl">{category?.name}</h1>
          </div>
          {!!category?.children?.length && (
            <div className="container">
              <nav
                aria-label={`${category.name}: উপবিভাগ`}
                className="scroll-x -mx-4 flex gap-5 border-t px-4 pt-2 md:mx-0 md:flex-wrap md:px-0"
              >
                {category.children.map((child) => (
                  <ActiveLink
                    key={child._id}
                    className="shrink-0 py-2 text-sm font-medium whitespace-nowrap hover:text-blue-900 dark:hover:text-blue-300"
                    href={`/category/${child.slug}`}
                  >
                    {child.name}
                  </ActiveLink>
                ))}
              </nav>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default CategoryNewsPageHeaderSection;
