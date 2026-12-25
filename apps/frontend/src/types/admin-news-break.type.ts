import type { Response } from "./response.type";

export type TStatus =
  "draft" | "pending" | "scheduled" | "published" | "archived";

export type TNewsBreak = {
  _id: string;
  // The article itself in lists, only its id when saving.
  news: string | { _id: string; title: string; slug?: string };
  status: TStatus;
  published_at?: Date;
  expired_at?: Date;
};

export type TNewsBreakResponse = Response<TNewsBreak>;
export type TNewsBreaksResponse = Response<TNewsBreak[]>;
