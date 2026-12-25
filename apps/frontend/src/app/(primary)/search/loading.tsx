import NewsCardSkeleton from "@/components/skeletons/cards-skeleton/NewsCardSkeleton";

const SearchPageLoading = () => (
  <div className="container min-h-[calc(100vh-4rem)] py-4 md:min-h-[calc(100vh-8rem)] md:py-8">
    <div className="animate-pulse">
      <div className="bg-muted mt-1 mb-4 h-8 w-36 rounded" />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="bg-muted col-span-2 h-11 rounded-md md:h-10" />
        <div className="bg-muted h-11 rounded-md md:h-10" />
        <div className="bg-muted h-11 rounded-md md:h-10" />
      </div>
      <div className="mb-4 h-15.5 border-y md:h-14.5" />
    </div>
    <div className="news-list">
      {Array.from({ length: 8 }).map((_, index) => (
        <NewsCardSkeleton key={index} type="list" className="md:h-32" />
      ))}
    </div>
  </div>
);

export default SearchPageLoading;
