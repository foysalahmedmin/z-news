import type { ErrorResponse } from "@/types/response.type";
import type { AxiosError } from "axios";
import { toast } from "react-toastify";

/** The server's own words; a rejected field says more than "Validation Error". */
export const toastError = (error: AxiosError<ErrorResponse>) => {
  const { sources, message } = error.response?.data ?? {};
  // admin-api.ts has already shown a refusal.
  if (error.response?.status === 403) return;
  toast.error(
    (error.response?.status === 400 && sources?.[0]?.message) ||
      message ||
      "That did not work. Try again.",
  );
};
