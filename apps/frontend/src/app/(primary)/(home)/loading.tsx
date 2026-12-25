import CategoryNewsSectionSkeleton from "@/components/skeletons/sections-skeleton/CategoryNewsSectionSkeleton";
import NewsFeaturedSectionSkeleton from "@/components/skeletons/sections-skeleton/NewsFeaturedSectionSkeleton";

const HomePageLoading: React.FC = () => {
  return (
    <div className="space-y-8 py-4 md:space-y-16 md:py-10">
      <NewsFeaturedSectionSkeleton />
      <CategoryNewsSectionSkeleton />
    </div>
  );
};

export default HomePageLoading;
