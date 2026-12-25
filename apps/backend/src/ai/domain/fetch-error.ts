export type TAiFetchErrorKind =
  | 'refused-address' // private or unsupported address, or a host outside the whitelist
  | 'robots' // robots.txt does not allow it
  | 'denied' // 401, 403, 451
  | 'gone' // 404, 410
  | 'busy' // 429, 503: try again in the next run
  | 'network'
  | 'unusable'; // wrong type, too large, or no text found

export class AiFetchError extends Error {
  constructor(
    public readonly kind: TAiFetchErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'AiFetchError';
  }
}
