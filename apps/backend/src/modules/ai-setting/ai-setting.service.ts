import httpStatus from 'http-status';
import { nextSlots, smallestGap } from '../../ai/domain/slot.util';
import AppError from '../../builder/app-error';
import { recordAudit } from '../ai-audit-log/ai-audit-log.service';
import { TAiActor } from '../ai-audit-log/ai-audit-log.type';
import { changesOf, flatten } from '../ai-audit-log/ai-audit-log.util';
import { WORKER_STALE_MS } from './ai-setting.constant';
import * as AiSettingRepository from './ai-setting.repository';
import { TAiSettingPayload } from './ai-setting.type';

const NEXT_RUNS = 5;

const workerStatus = async () => {
  const state = await AiSettingRepository.findWorkerState();
  const heartbeat_at = state?.heartbeat_at ?? null;
  return {
    is_online:
      !!heartbeat_at && Date.now() - heartbeat_at.getTime() < WORKER_STALE_MS,
    heartbeat_at,
    app_version: state?.app_version ?? null,
  };
};

export const getSetting = async () => {
  const [document, worker] = await Promise.all([
    AiSettingRepository.findSettings(),
    workerStatus(),
  ]);
  const setting = document.toObject();
  return {
    ...setting,
    worker,
    next_runs: setting.enabled
      ? nextSlots(setting.schedule, new Date(), NEXT_RUNS).map(
          (slot) => slot.at,
        )
      : [],
  };
};

export const updateSetting = async (
  actor: TAiActor,
  { reason, ...payload }: TAiSettingPayload & { reason?: string },
) => {
  const current = (await AiSettingRepository.findSettings()).toObject();

  const schedule = { ...current.schedule, ...payload.schedule };
  if (smallestGap(schedule.times) < schedule.min_gap_minutes) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      `Two runs must be at least ${schedule.min_gap_minutes} minutes apart`,
    );
  }
  if (schedule.grace_minutes >= schedule.min_gap_minutes) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      'The grace time must be shorter than the smallest gap between two runs',
    );
  }

  const changes = changesOf(current, payload);
  if (!changes.length) return await getSetting();

  const switchedOn = payload.enabled === true && !current.enabled;
  // Times that passed while the feature was off must not start a run now.
  if (switchedOn) {
    await AiSettingRepository.updateWorkerState({ last_tick_at: new Date() });
  }
  const updated = await AiSettingRepository.updateSettings(
    {
      ...flatten(payload),
      ...(switchedOn && { stop_requested_at: null }),
      updated_by: actor._id,
    },
    current.version,
  );
  if (!updated) {
    throw new AppError(
      httpStatus.CONFLICT,
      'Someone else changed the settings. Reload the page and try again.',
    );
  }
  await recordAudit(actor, {
    action: 'ai-setting.update',
    entity_type: 'ai-setting',
    entity_id: 'global',
    changes,
    reason,
  });
  return await getSetting();
};

// Switches everything off and tells the worker to break off what it is doing right now.
export const emergencyStop = async (actor: TAiActor, reason?: string) => {
  await AiSettingRepository.findSettings();
  await AiSettingRepository.updateSettings({
    enabled: false,
    stop_requested_at: new Date(),
    updated_by: actor._id,
  });
  await recordAudit(actor, {
    action: 'ai-setting.stop',
    entity_type: 'ai-setting',
    entity_id: 'global',
    reason,
  });
  return await getSetting();
};

// Without a worker a request would wait unseen, so say it at once.
export const assertWorkerOnline = async (): Promise<void> => {
  if (!(await workerStatus()).is_online) {
    throw new AppError(
      httpStatus.SERVICE_UNAVAILABLE,
      'The AI worker is not running',
    );
  }
};
