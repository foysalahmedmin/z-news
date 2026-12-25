// Overview pages, whose address is the start of other menu entries' addresses.
const OVERVIEWS = ["/admin", "/admin/ai-automation"];

/**
 * Determines whether a menu path should be treated as "active" for the
 * given pathname.
 *
 * Exact match is always active. Prefix match (`pathname` starting with
 * `path + "/"`) is also active so nested routes (e.g. an edit page under a
 * list page) highlight their parent menu item — except for the overviews,
 * which would otherwise match every page below them.
 */
export function isPathActive(
  pathname: string | null | undefined,
  path?: string,
): boolean {
  if (!pathname || !path) return false;
  if (pathname === path) return true;
  if (OVERVIEWS.includes(path)) return false;
  return pathname.startsWith(`${path}/`);
}
