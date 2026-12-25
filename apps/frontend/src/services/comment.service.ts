import api from "@/lib/api";
import { TCommentResponse, TCommentsResponse } from "@/types/comment.type";
import { TReactionType } from "@/types/reaction.type";

// Guests are recognised by the API's guest cookie, so every call sends cookies.
const WITH_COOKIES = { credentials: "include" } as const;

type TCommentPayload = { name: string; email: string; content: string };

export const fetchThreadedComments = async (
  newsId: string,
): Promise<TCommentsResponse> => {
  const response = await api.get(
    `/api/comment-enhanced/news/${newsId}/threaded`,
    WITH_COOKIES,
  );
  return response.data as TCommentsResponse;
};

export const createComment = async (
  payload: TCommentPayload & { news: string },
): Promise<TCommentResponse> => {
  const response = await api.post("/api/comment", payload, WITH_COOKIES);
  return response.data as TCommentResponse;
};

export const updateComment = async (
  _id: string,
  payload: Partial<TCommentPayload>,
): Promise<TCommentResponse> => {
  const response = await api.patch(
    `/api/comment/${_id}/self`,
    payload,
    WITH_COOKIES,
  );
  return response.data as TCommentResponse;
};

export const deleteComment = async (_id: string): Promise<TCommentResponse> => {
  const response = await api.delete(`/api/comment/${_id}/self`, WITH_COOKIES);
  return response.data as TCommentResponse;
};

// The calls below need a signed-in reader.

export const createCommentReply = async (
  commentId: string,
  payload: TCommentPayload,
): Promise<TCommentResponse> => {
  const response = await api.post(
    `/api/comment-enhanced/${commentId}/reply`,
    payload,
  );
  return response.data as TCommentResponse;
};

export const addCommentReaction = async (
  commentId: string,
  type: TReactionType,
): Promise<TCommentResponse> => {
  const response = await api.post(
    `/api/comment-enhanced/${commentId}/reaction`,
    { type },
  );
  return response.data as TCommentResponse;
};

export const flagComment = async (
  commentId: string,
  reason: string,
): Promise<TCommentResponse> => {
  const response = await api.post(`/api/comment-enhanced/${commentId}/flag`, {
    reason,
  });
  return response.data as TCommentResponse;
};
