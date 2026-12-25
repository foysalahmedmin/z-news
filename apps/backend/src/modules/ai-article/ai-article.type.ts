import { Document, Types } from 'mongoose';
import { TAiExtractedArticle } from '../../ai/domain/ai.type';

export type TAiArticle = Omit<TAiExtractedArticle, 'published_at'> & {
  source: Types.ObjectId | string;
  run: Types.ObjectId | string;
  // Of the canonical address; other addresses that led to the page are aliases.
  url_hash: string;
  alias_hashes: string[];
  category_hint?: string;
  published_at: Date;
  // The page gave no time, so the time of the fetch was used.
  is_published_at_guessed: boolean;
  fetched_at: Date;
  // The local date of the run's slot.
  day_key: string;
  expire_at: Date;
};

export type TAiArticleDocument = TAiArticle & Document<Types.ObjectId>;
