import type { TNews } from "@/types/admin-news.type";
import { parseYouTubeUrl } from "@/utils/youtubeUrlUtils";

export type TNewsArticleMediaSectionProps = {
  news?: TNews;
};

const NewsArticleMediaSection: React.FC<TNewsArticleMediaSectionProps> = ({
  news,
}) => {
  const embed = news?.youtube && parseYouTubeUrl(news.youtube).url;

  const media = [
    {
      title: "Main picture",
      content: news?.thumbnail?.url && (
        <img
          src={news.thumbnail.url}
          alt={news.thumbnail.caption || ""}
          className="w-full rounded-md"
        />
      ),
    },
    {
      title: "Video file",
      content: news?.video?.url && (
        <video
          controls
          preload="metadata"
          src={news.video.url}
          poster={news.thumbnail?.url}
          className="w-full rounded-md"
        />
      ),
    },
    {
      title: "YouTube",
      content: embed ? (
        <iframe
          src={embed}
          title="YouTube video"
          loading="lazy"
          allowFullScreen
          className="aspect-video w-full rounded-md"
        />
      ) : (
        news?.youtube && (
          <p className="text-destructive text-sm break-all">
            Not a YouTube address: {news.youtube}
          </p>
        )
      ),
    },
  ].filter(({ content }) => content);

  if (!media.length) {
    return (
      <p className="text-muted-foreground py-6 text-center text-sm">
        This article has no picture or video.
      </p>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {media.map(({ title, content }) => (
        <section key={title}>
          <h2 className="mb-2 font-semibold">{title}</h2>
          {content}
        </section>
      ))}
    </div>
  );
};

export default NewsArticleMediaSection;
