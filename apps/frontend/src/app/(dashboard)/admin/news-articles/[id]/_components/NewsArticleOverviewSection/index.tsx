import DetailList from "@/components/partials/admin/DetailList";
import type { TNews } from "@/types/admin-news.type";
import { formatDateEn } from "@/utils/formatDate";

export type TNewsArticleOverviewSectionProps = {
  news?: TNews;
};

const yesNo = (value?: boolean) => (value ? "Yes" : "No");

const NewsArticleOverviewSection: React.FC<
  TNewsArticleOverviewSectionProps
> = ({ news }) => (
  <div className="space-y-6">
    {news?.description && (
      <p className="max-w-prose leading-relaxed">{news.description}</p>
    )}
    <DetailList
      items={[
        ["Category", news?.category?.name],
        [
          "Also in",
          news?.categories
            ?.filter(({ _id }) => _id !== news.category?._id)
            .map(({ name }) => name)
            .join(", "),
        ],
        ["Event", news?.event?.name],
        ["Tags", news?.tags?.join(", ")],
        [
          "Layout",
          <span key="layout" className="capitalize">
            {news?.layout || "default"}
          </span>,
        ],
        ["Featured", yesNo(news?.is_featured)],
        ["Headline", yesNo(news?.is_news_headline)],
        ["Breaking news", yesNo(news?.is_news_break)],
        ["Published", formatDateEn(news?.published_at, true)],
        ["Created", formatDateEn(news?.created_at, true)],
        ["Updated", formatDateEn(news?.updated_at, true)],
        ["Edited", news?.edited_at && formatDateEn(news.edited_at, true)],
        ["Address", news && `/news/${news.slug}`],
        ["ID", news?._id],
      ]}
    />
  </div>
);

export default NewsArticleOverviewSection;
