import type { TCategory } from "@/types/admin-category.type";

export type TCategoryOption = { _id: string; name: string; depth: number };

/** The category tree as one list, each entry with its depth. */
export const flattenCategories = (
  categories: TCategory[] = [],
  depth = 0,
): TCategoryOption[] =>
  categories.flatMap(({ _id, name, children }) => [
    { _id, name, depth },
    ...flattenCategories(children, depth + 1),
  ]);
