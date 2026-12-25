/**
 * Was the password changed after this token was issued? Tokens carry whole
 * seconds only, so a token made in the second its password was set (every
 * sign-up) is not older than that password.
 */
export const isPasswordNewer = (
  passwordChangedAt: string | Date | undefined,
  tokenIssuedAt: number,
) =>
  !!passwordChangedAt &&
  Math.floor(new Date(passwordChangedAt).getTime() / 1000) > tokenIssuedAt;
