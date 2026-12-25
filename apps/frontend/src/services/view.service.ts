import api from "@/lib/api";
import { Response } from "@/types/response.type";

// Records one view of the article (as the signed-in user, or as the guest
// identified by the API's guest cookie) and returns the view count in meta.
export const recordNewsView = async (
  newsId: string,
): Promise<Response<null>> => {
  const response = await api.post(`/api/view/news/${newsId}/self`, undefined, {
    credentials: "include",
  });
  return response.data as Response<null>;
};
