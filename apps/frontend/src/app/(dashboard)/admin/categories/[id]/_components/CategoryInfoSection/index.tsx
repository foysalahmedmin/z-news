import DetailHeader from "@/components/partials/admin/DetailHeader";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import Icon from "@/components/ui/Icon";
import type { TCategory } from "@/types/admin-category.type";

type CategoryInfoSectionProps = {
  category?: Partial<TCategory>;
};

const CategoryInfoSection: React.FC<CategoryInfoSectionProps> = ({
  category,
}) => (
  <DetailHeader
    media={
      category?.thumbnail ? (
        <img
          src={category.thumbnail}
          alt=""
          className="size-20 shrink-0 rounded-md object-cover"
        />
      ) : (
        <span className="bg-muted text-muted-foreground flex size-20 shrink-0 items-center justify-center rounded-md">
          <Icon className="size-9" name={category?.icon || "blocks"} />
        </span>
      )
    }
    title={category?.name}
    meta={[category?.slug, `Order ${category?.sequence ?? "–"}`]}
    badges={
      <>
        <StatusBadge status={category?.status} />
        {category?.is_featured && <StatusBadge status="featured" />}
      </>
    }
  />
);

export default CategoryInfoSection;
