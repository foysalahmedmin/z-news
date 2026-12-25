import NewsCardSkeleton from "../../cards-skeleton/NewsCardSkeleton";

const NewsFeaturedSectionSkeleton: React.FC = () => {
  return (
    <section className="container space-y-3 md:space-y-10">
      <NewsCardSkeleton
        type="list"
        lead
        className="text-xl md:text-2xl lg:text-5xl"
      />
      <hr />
      <div className="news-rows md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <NewsCardSkeleton key={index} type="grid" />
        ))}
      </div>
    </section>
  );
};

export default NewsFeaturedSectionSkeleton;
