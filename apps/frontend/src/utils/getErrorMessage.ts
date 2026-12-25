/**
 * What to tell a reader about a failed request. API messages are written in
 * English for developers, so forms name the statuses they can explain.
 */
export const getErrorMessage = (
  error: unknown,
  messages: Record<number, string> = {},
): string => {
  const status = (error as { response?: { status?: number } })?.response
    ?.status;
  if (status && messages[status]) return messages[status];
  if (status === 429) {
    return "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।";
  }
  return "কাজটি করা যায়নি। আবার চেষ্টা করুন।";
};
