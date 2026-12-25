/** A name as part of a web address. Bangla letters stay as they are. */
export const toSlug = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[?#&=/\\%]/g, "")
    .replace(/\s+/g, "-");
