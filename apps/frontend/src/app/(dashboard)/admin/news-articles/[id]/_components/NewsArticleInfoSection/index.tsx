import DetailHeader from "@/components/partials/admin/DetailHeader";
import StatusBadge from "@/components/partials/admin/StatusBadge";
import type { TNews } from "@/types/admin-news.type";
import { formatDateEn } from "@/utils/formatDate";
import { getThumbnail } from "@/utils/getThumbnail";

type NewsInfoSectionProps = {
  news?: Partial<TNews>;
};

const NewsArticleInfoSection: React.FC<NewsInfoSectionProps> = ({ news }) => (
  <DetailHeader
    media={
      <img
        src={getThumbnail(news?.thumbnail?.url, news?.youtube)}
        alt=""
        className="aspect-video w-full shrink-0 rounded-md object-cover sm:w-52"
      />
    }
    title={news?.title}
    meta={[
      news?.category?.name,
      news?.writer || news?.author?.name,
      news?.published_at && formatDateEn(news.published_at, true),
    ]}
    badges={
      <>
        <StatusBadge status={news?.status || "draft"} />
        {news?.is_featured && <StatusBadge status="featured" />}
      </>
    }
  />
);

export default NewsArticleInfoSection;
