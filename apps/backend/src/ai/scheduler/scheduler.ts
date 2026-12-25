/* eslint-disable no-console */
import { TAiSettings, TAiSourceConfig } from '../domain/ai.type';
import { dueSlots } from '../domain/slot.util';
import { TAiCommandRecord, TCommandQueue } from '../ports/command-queue.port';
import { TNotifier } from '../ports/notifier.port';
import { TAiRunRecord, TRunStore } from '../ports/run-store.port';
import { TSettingStore } from '../ports/setting-store.port';

const MINUTE = 60 * 1000;
const TICK_MS = 5 * 1000;
const LEASE_MS = 2 * MINUTE;
const COMMAND_EXPIRES_MS = 10 * MINUTE;
const MAX_RESUMES = 3;
const RUNS_URL = '/admin/ai-automation/runs';

type TStopReason = 'emergency-stop' | 'shutdown' | 'lease-lost';

type TJob = {
  id: string;
  started_at: Date;
  lease_until: Date;
  controller: AbortController;
  stop_reason?: TStopReason;
  done: Promise<void>;
};

type TDeps = {
  runs: TRunStore;
  settings: TSettingStore;
  commands: TCommandQueue;
  notifier: TNotifier;
  graph_version: number;
  executeRun: (run: TAiRunRecord, signal: AbortSignal) => Promise<void>;
  closeRun: (
    id: string,
    status: 'failed' | 'cancelled',
    error: string,
  ) => Promise<void>;
  testSource: (
    source: TAiSourceConfig,
    signal: AbortSignal,
  ) => Promise<unknown>;
  // After every tick that worked.
  onTick?: () => void;
};

// '2026-12-25T14:20@Asia/Dhaka' reads '2026-12-25 14:20 Asia/Dhaka'.
const nameOf = (slot_key: string) =>
  slot_key.startsWith('manual:')
    ? 'a run started by hand'
    : slot_key.replace('T', ' ').replace('@', ' ');

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const stop = (job: TJob | null, reason: TStopReason) => {
  if (!job || job.stop_reason) return;
  job.stop_reason = reason;
  job.controller.abort(new Error(reason));
};

// A tick never waits for a run or a test fetch: it starts them and returns, so that the
// heartbeat, the leases and a stop request keep working meanwhile.
export const createScheduler = ({
  runs,
  settings,
  commands,
  notifier,
  graph_version,
  executeRun,
  closeRun,
  testSource,
  onTick,
}: TDeps) => {
  let run: TJob | null = null;
  let test: TJob | null = null;
  let closing = false;
  let timer: NodeJS.Timeout | undefined;
  let ticking: Promise<void> = Promise.resolve();

  const startJob = (
    id: string,
    now: Date,
    work: (job: TJob) => Promise<void>,
  ): TJob => {
    const job: TJob = {
      id,
      started_at: now,
      lease_until: new Date(now.getTime() + LEASE_MS),
      controller: new AbortController(),
      done: Promise.resolve(),
    };
    job.done = work(job)
      .catch((error) => console.error(`❌ AI job ${id}:`, error))
      .finally(() => {
        if (run === job) run = null;
        if (test === job) test = null;
      });
    return job;
  };

  const workOnRun = async (record: TAiRunRecord, job: TJob) => {
    const { id, resumes } = record;
    try {
      if (resumes > MAX_RESUMES) {
        throw new Error(`The worker stopped ${resumes} times during this run`);
      }
      if (record.graph_version && record.graph_version !== graph_version) {
        throw new Error('graph-version-mismatch');
      }
      if (resumes) {
        await runs.log(id, 'warn', 'Resumed after the worker had stopped');
      }
      await executeRun(record, job.controller.signal);
    } catch (error) {
      if (job.stop_reason === 'lease-lost') return;
      if (job.stop_reason === 'shutdown') return await runs.release(id);
      if (job.stop_reason) {
        return await closeRun(id, 'cancelled', 'Emergency stop');
      }
      await closeRun(id, 'failed', messageOf(error));
    }
  };

  const workOnTest = async (
    { id, payload }: TAiCommandRecord,
    job: TJob,
  ): Promise<void> => {
    try {
      const result = await testSource(payload, job.controller.signal);
      await commands.finish(id, { result });
    } catch (error) {
      // Another worker takes it over when the claim ends.
      if (job.stop_reason === 'shutdown') return;
      await commands.finish(id, { error: messageOf(error) });
    }
  };

  const switchedOff = async ({ stop_requested_at }: TAiSettings, now: Date) => {
    // Without an emergency stop the run sees the switch itself, before its next item.
    if (stop_requested_at) {
      stop(run, 'emergency-stop');
      if (test && test.started_at < stop_requested_at) {
        stop(test, 'emergency-stop');
      }
      await commands.expire(stop_requested_at);
    }
    await runs.skipQueued();
    await runs.cancelAbandoned(now);
    await settings.setLastTick(now);
  };

  const switchedOn = async (
    { schedule }: TAiSettings,
    last_tick: Date,
    now: Date,
  ) => {
    const oldest = new Date(now.getTime() - schedule.grace_minutes * MINUTE);
    const due = dueSlots(schedule, last_tick, now);
    const missed: string[] = [];
    for (const slot of due) {
      // After an outage only the newest slot runs, so there are no catch-up runs in a row.
      const in_time = slot === due.at(-1) && slot.at >= oldest;
      const opened = await runs.openSlot(slot, in_time ? 'queued' : 'missed');
      if (opened && !in_time) missed.push(slot.slot_key);
    }
    await settings.setLastTick(now);
    missed.push(...(await runs.missOverdue(oldest)));
    if (missed.length) {
      await notifier.alert({
        title:
          missed.length > 1 ? 'AI runs were missed' : 'An AI run was missed',
        message: `The AI worker was not running or still busy: ${missed.map(nameOf).join(', ')}`,
        url: RUNS_URL,
      });
    }

    if (run || closing) return;
    const record = await runs.claim(now, new Date(now.getTime() + LEASE_MS));
    if (record) run = startJob(record.id, now, (job) => workOnRun(record, job));
  };

  const tick = async (now = new Date()): Promise<void> => {
    // Checked first, because it must work without the database too.
    if (run && now > run.lease_until) stop(run, 'lease-lost');

    const last_tick = await settings.beat(now);
    if (run && !run.stop_reason) {
      const until = new Date(now.getTime() + LEASE_MS);
      const job = run;
      if (await runs.renew(job.id, until)) job.lease_until = until;
      else stop(job, 'lease-lost');
    }

    const current = await settings.read();
    if (current.enabled) await switchedOn(current, last_tick ?? now, now);
    else await switchedOff(current, now);

    await commands.expire(new Date(now.getTime() - COMMAND_EXPIRES_MS));
    if (test || closing) return;
    const command = await commands.claim(
      now,
      new Date(now.getTime() + LEASE_MS),
    );
    if (command) {
      test = startJob(command.id, now, (job) => workOnTest(command, job));
    }
  };

  const loop = () => {
    ticking = tick()
      .then(onTick, (error) => console.error('❌ AI worker tick:', error))
      .then(() => {
        if (!closing) timer = setTimeout(loop, TICK_MS);
      });
  };

  return {
    tick,
    start: loop,

    // Breaks off what is going on and gives the run back for the next worker.
    async shutdown() {
      closing = true;
      clearTimeout(timer);
      stop(run, 'shutdown');
      stop(test, 'shutdown');
      await ticking;
      // A tick that was under way may have started one more.
      stop(run, 'shutdown');
      stop(test, 'shutdown');
      await Promise.all([run?.done, test?.done]);
    },
  };
};
