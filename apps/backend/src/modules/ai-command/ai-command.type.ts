import { Document, Types } from 'mongoose';
import { TAiExtractedArticle, TAiSourceConfig } from '../../ai/domain/ai.type';

export type TAiCommandStatus =
  'pending' | 'claimed' | 'done' | 'failed' | 'expired';

export type TAiSourceTestResult = {
  found: number;
  errors: string[];
  items: {
    url: string;
    error?: string;
    article?: Pick<
      TAiExtractedArticle,
      | 'title'
      | 'lede'
      | 'word_count'
      | 'language'
      | 'published_at'
      | 'content_kind'
      | 'content_status'
      | 'extraction_method'
    >;
  }[];
};

// Work the admin panel asks the worker to do.
export type TAiCommand = {
  type: 'source.test';
  payload: TAiSourceConfig;
  status: TAiCommandStatus;
  claimed_by?: string | null;
  claimed_until?: Date | null;
  attempts: number;
  requested_by: Types.ObjectId | string;
  finished_at?: Date;
  result?: TAiSourceTestResult;
  error?: string;
  expire_at: Date;
  created_at?: Date;
};

export type TAiCommandDocument = TAiCommand & Document<Types.ObjectId>;
