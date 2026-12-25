import NewsCard from "@/components/cards/NewsCard";
import { TNews } from "@/types/news.type";

const NewsFeaturedSection: React.FC<{ data: TNews[] }> = ({ data }) => {
  const [lead, ...bottom] = data;
  if (!lead) return null;

  return (
    <section>
      <div className="container space-y-3 md:space-y-10">
        <NewsCard
          className="text-xl md:gap-6 md:text-2xl lg:text-5xl"
          classNameThumbnail="lg:w-1/3"
          classNameDescription="text-base md:mt-auto md:line-clamp-4 md:text-[0.5em] lg:line-clamp-5"
          type="list"
          lead
          news={lead}
          sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
          preload // home page LCP image
        />

        {bottom.length > 0 && (
          <>
            <hr />
            <div className="news-rows md:grid-cols-2 lg:grid-cols-4">
              {bottom.map((item) => (
                <NewsCard
                  classNameDescription="mt-auto"
                  type="grid"
                  news={item}
                  sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 34vw"
                  key={item._id}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default NewsFeaturedSection;
