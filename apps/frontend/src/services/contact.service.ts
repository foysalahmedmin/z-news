import api from "@/lib/api";
import type { TContactPayload } from "@/types/contact.type";

export const submitContact = async (payload: TContactPayload) => {
  await api.post("/api/contact", payload);
};
