import DetailList from "@/components/partials/admin/DetailList";
import type { TCategory } from "@/types/admin-category.type";

export type TCategoryOverviewSectionProps = {
  category?: Partial<TCategory>;
};

const CategoryOverviewSection: React.FC<TCategoryOverviewSectionProps> = ({
  category,
}) => (
  <div className="space-y-6">
    {category?.description && (
      <p className="max-w-prose leading-relaxed">{category.description}</p>
    )}
    <DetailList
      items={[
        [
          "Layout",
          <span key="layout" className="capitalize">
            {category?.layout || "default"}
          </span>,
        ],
        ["Subcategories", category?.children?.length || 0],
        ["Parent category", category?.category],
        ["ID", category?._id],
      ]}
    />
  </div>
);

export default CategoryOverviewSection;
