// The same limits as the backend's auth.validator.ts.
export const EMAIL_RULES = {
  required: "ইমেইল দিন।",
  pattern: {
    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: "ইমেইল ঠিকানাটি ঠিক নয়।",
  },
};

export const NEW_PASSWORD_RULES = {
  required: "পাসওয়ার্ড দিন।",
  minLength: { value: 6, message: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" },
  maxLength: { value: 72, message: "পাসওয়ার্ড ৭২ অক্ষরের বেশি হবে না।" },
};
