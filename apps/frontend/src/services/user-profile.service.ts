import api, { USER_COOKIE_KEY } from "@/lib/api";
import type { Response } from "@/types/response.type";
import type {
  TNotificationPreferences,
  TUserProfile,
} from "@/types/user-profile.type";
import { getCookie } from "cookies-next/client";

type TProfileResponse = Response<TUserProfile>;

const BASE = "/api/user-profile";

export const getMyProfile = async (): Promise<TProfileResponse> => {
  // Anonymous visitors have no profile; skip a request that can only 401.
  if (!getCookie(USER_COOKIE_KEY)) {
    return { success: false, message: "Not signed in" };
  }
  const response = await api.get(`${BASE}/me`);
  return response.data as TProfileResponse;
};

export const updateMyProfile = async (
  payload: Partial<
    Pick<TUserProfile, "bio" | "location" | "website" | "social_links">
  >,
): Promise<TProfileResponse> => {
  const response = await api.patch(`${BASE}/me`, payload);
  return response.data as TProfileResponse;
};

export const updateNotificationPreferences = async (payload: {
  notification_preferences?: Partial<TNotificationPreferences>;
  email_frequency?: TUserProfile["email_frequency"];
}): Promise<TProfileResponse> => {
  const response = await api.patch(`${BASE}/me/notifications`, payload);
  return response.data as TProfileResponse;
};

export const followAuthor = async (
  authorId: string,
): Promise<TProfileResponse> => {
  const response = await api.post(`${BASE}/follow/author`, {
    author_id: authorId,
  });
  return response.data as TProfileResponse;
};

export const unfollowAuthor = async (
  authorId: string,
): Promise<TProfileResponse> => {
  const response = await api.delete(`${BASE}/follow/author/${authorId}`);
  return response.data as TProfileResponse;
};

export const followCategory = async (
  categoryId: string,
): Promise<TProfileResponse> => {
  const response = await api.post(`${BASE}/follow/category`, {
    category_id: categoryId,
  });
  return response.data as TProfileResponse;
};

export const unfollowCategory = async (
  categoryId: string,
): Promise<TProfileResponse> => {
  const response = await api.delete(`${BASE}/follow/category/${categoryId}`);
  return response.data as TProfileResponse;
};

export const followTopic = async (topic: string): Promise<TProfileResponse> => {
  const response = await api.post(`${BASE}/follow/topic`, { topic });
  return response.data as TProfileResponse;
};

export const unfollowTopic = async (
  topic: string,
): Promise<TProfileResponse> => {
  const response = await api.delete(
    `${BASE}/follow/topic/${encodeURIComponent(topic)}`,
  );
  return response.data as TProfileResponse;
};

// Server-rendered pages: cached for a minute. A missing profile has no data.

export const getPublicProfile = async (
  userId: string,
): Promise<TProfileResponse> => {
  try {
    const response = await api.get(`${BASE}/${userId}`, {
      next: { revalidate: 60 },
    });
    return response.data as TProfileResponse;
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response
      ?.status;
    if (status === 400 || status === 404) return { success: false };
    throw error;
  }
};

export const getTopUsers = async (
  limit = 10,
): Promise<Response<TUserProfile[]>> => {
  const response = await api.get(`${BASE}/top?limit=${limit}`, {
    next: { revalidate: 60 },
  });
  return response.data as Response<TUserProfile[]>;
};
