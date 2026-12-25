import { TNews } from "@/types/news.type";
import { parseYouTubeUrl } from "./youtubeUrlUtils";

/** The picture an article shows to readers, if it has one. */
export const getNewsImage = (news?: Partial<TNews>): string | undefined =>
  news?.thumbnail?.url ||
  (news?.youtube && parseYouTubeUrl(news.youtube).thumbnails.default) ||
  undefined;
