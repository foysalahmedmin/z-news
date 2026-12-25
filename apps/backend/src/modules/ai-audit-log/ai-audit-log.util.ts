import { Request } from 'express';
import { isDeepStrictEqual } from 'util';
import { TAiActor, TAiAuditChange } from './ai-audit-log.type';

export const actorOf = (req: Request): TAiActor => ({
  _id: req.user._id,
  role: req.user.role,
  ip: req.ip,
});

const isPlain = (value: unknown): value is Record<string, unknown> =>
  Object.prototype.toString.call(value) === '[object Object]' &&
  Object.getPrototypeOf(value) === Object.prototype;

// { a: { b: 1 } } becomes { 'a.b': 1 }; lists, dates and ids stay whole.
export const flatten = (
  value: Record<string, unknown>,
  prefix = '',
): Record<string, unknown> =>
  Object.assign(
    {},
    ...Object.entries(value).map(([key, inner]) =>
      isPlain(inner)
        ? flatten(inner, `${prefix}${key}.`)
        : { [`${prefix}${key}`]: inner },
    ),
  );

// The fields of `payload` that differ from what was stored.
export const changesOf = (
  before: Record<string, unknown>,
  payload: Record<string, unknown>,
): TAiAuditChange[] => {
  const old = flatten(before);
  return Object.entries(flatten(payload))
    .map(([field, after]) => ({ field, before: old[field] ?? null, after }))
    .filter(({ before, after }) => !isDeepStrictEqual(before, after ?? null));
};
