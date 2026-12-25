/** A date as the value of a `datetime-local` input, in the editor's own time zone. */
export const toDateInput = (date?: Date | string | null) => {
  if (!date) return "";
  const value = new Date(date);
  return new Date(value.getTime() - value.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};

/** The moment picked in a `datetime-local` input; undefined when empty. */
export const fromDateInput = (value?: string) =>
  value ? new Date(value).toISOString() : undefined;
