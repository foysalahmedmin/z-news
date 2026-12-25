// The worker writes a heartbeat every few seconds; older than this means it is not running.
export const WORKER_STALE_MS = 60 * 1000;
