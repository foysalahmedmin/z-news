import NewsCard from "@/components/cards/NewsCard";
import { fetchBulkNews } from "@/services/news.service";
import { Clock } from "lucide-react";

const RecentNewsSection = async () => {
  const { data } = await fetchBulkNews({
    page: 1,
    limit: 8,
    sort: "-published_at",
  });

  if (!data?.length) return null;

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-2">
        <Clock size={20} />
        <h2 className="text-xl font-bold">সাম্প্রতিক সংবাদ</h2>
      </div>

      <div className="space-y-2">
        {data.map((item) => (
          <div key={item._id} className="border-b py-2 last:border-b-0">
            <NewsCard
              className="text-sm"
              classNameThumbnail="md:w-1/3"
              classNameDescription="hidden"
              news={item}
              type="list"
              sizes="10vw"
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default RecentNewsSection;
