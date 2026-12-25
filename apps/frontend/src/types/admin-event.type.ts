import type { Response } from "./response.type";

export type TStatus = "active" | "inactive";

export type TEvent = {
  _id: string;
  category?: {
    _id: string;
    name: string;
  };
  icon?: string;
  thumbnail?: string;
  name: string;
  slug: string;
  description?: string;
  is_featured?: boolean;
  status: TStatus;
  layout?: "default" | "standard" | "featured" | "minimal";
  published_at?: string;
  expired_at?: string;
};

export type TEventCreatePayload = {
  category?: string;
  icon?: string;
  thumbnail?: string;
  name: string;
  slug: string;
  description?: string;
  is_featured?: boolean;
  status: TStatus;
  layout?: "default" | "standard" | "featured" | "minimal";
  published_at?: string;
  expired_at?: string;
};

export type TEventUpdatePayload = {
  category?: string | null;
  icon?: string;
  name?: string;
  slug?: string;
  description?: string;
  is_featured?: boolean;
  status?: TStatus;
  layout?: "default" | "standard" | "featured" | "minimal";
  published_at?: string;
  expired_at?: string | null;
};

export type TEventResponse = Response<TEvent>;
export type TEventsResponse = Response<TEvent[]>;
