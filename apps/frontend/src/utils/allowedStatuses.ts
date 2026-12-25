/**
 * The statuses a person may choose. Publishing is up to the newsroom; others
 * draft or submit for review. The current one stays visible either way.
 */
export const allowedStatuses = <T extends string>(
  statuses: readonly T[],
  isEditorial: boolean,
  current?: string,
) =>
  statuses.filter(
    (status) =>
      isEditorial ||
      ["draft", "pending"].includes(status) ||
      status === current,
  );
