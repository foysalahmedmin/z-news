import api from "@/lib/api";
import { TReactionResponse, TReactionType } from "@/types/reaction.type";

// Guests are recognised by the API's guest cookie, so every call sends cookies.
const WITH_COOKIES = { credentials: "include" } as const;

export const fetchNewsReaction = async (
  newsId: string,
): Promise<TReactionResponse> => {
  const response = await api.get(
    `/api/reaction/news/${newsId}/self`,
    WITH_COOKIES,
  );
  return response.data as TReactionResponse;
};

export const createReaction = async (payload: {
  news: string;
  type: TReactionType;
}): Promise<TReactionResponse> => {
  const response = await api.post("/api/reaction", payload, WITH_COOKIES);
  return response.data as TReactionResponse;
};

export const updateReaction = async (
  _id: string,
  payload: { type: TReactionType },
): Promise<TReactionResponse> => {
  const response = await api.patch(
    `/api/reaction/${_id}/self`,
    payload,
    WITH_COOKIES,
  );
  return response.data as TReactionResponse;
};

export const deleteReaction = async (
  _id: string,
): Promise<TReactionResponse> => {
  const response = await api.delete(`/api/reaction/${_id}/self`, WITH_COOKIES);
  return response.data as TReactionResponse;
};
