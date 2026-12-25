import { TAiSource, TAiSourceHealth, TAiSourceResult } from './ai.type';

const FAILURES_BEFORE_ALERT = 3;
const QUIET_AFTER_MS = 48 * 60 * 60 * 1000;

// Manual runs (no time of day) take every source. So does a source whose own times are no
// longer in the schedule, because it would otherwise never be fetched again.
export const isSourceDue = (
  { schedule_slots }: Pick<TAiSource, 'schedule_slots'>,
  times: string[],
  time?: string,
): boolean =>
  !time ||
  schedule_slots.includes(time) ||
  !schedule_slots.some((slot) => times.includes(slot));

export const nextHealth = (
  health: TAiSourceHealth,
  result: Pick<TAiSourceResult, 'status' | 'added' | 'error'>,
  denied: boolean,
  now: Date,
): TAiSourceHealth => {
  const error = result.error
    ? { last_error: result.error, last_error_at: now }
    : {};

  if (result.status === 'failed') {
    const consecutive_failures = health.consecutive_failures + 1;
    const consecutive_denials = denied ? health.consecutive_denials + 1 : 0;
    return {
      ...health,
      ...error,
      consecutive_failures,
      consecutive_denials,
      status:
        consecutive_denials >= FAILURES_BEFORE_ALERT
          ? 'blocked'
          : consecutive_failures >= FAILURES_BEFORE_ALERT
            ? 'failing'
            : 'degraded',
    };
  }

  const last_new_item_at = result.added ? now : health.last_new_item_at;
  const quiet =
    !!last_new_item_at &&
    now.getTime() - last_new_item_at.getTime() > QUIET_AFTER_MS;
  return {
    ...health,
    ...error,
    status: quiet || result.status === 'partial' ? 'degraded' : 'ok',
    last_success_at: now,
    last_new_item_at,
    consecutive_failures: 0,
    consecutive_denials: 0,
  };
};
