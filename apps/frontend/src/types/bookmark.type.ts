import type { TNews } from "./news.type";
import type { Response } from "./response.type";

export type TBookmark = {
  _id: string;
  user: string;
  /** null once the story itself has been removed. */
  news: Partial<TNews> | null;
  reading_list?: string;
  notes?: string;
  is_read: boolean;
  read_at?: string;
  created_at?: string;
  updated_at?: string;
};

export type TBookmarkResponse = Response<TBookmark>;
export type TBookmarksResponse = Response<TBookmark[]>;

export type TReadingList = {
  _id: string;
  /** An id in my own lists, the owner everywhere else. */
  user: string | { _id: string; name: string; image?: string };
  name: string;
  description?: string;
  is_public: boolean;
  bookmarks: TBookmark[];
  followers: string[];
  bookmark_count?: number;
  created_at?: string;
  updated_at?: string;
};

export type TReadingListResponse = Response<TReadingList>;
export type TReadingListsResponse = Response<TReadingList[]>;
