import httpStatus from 'http-status';
import { Types } from 'mongoose';
import { dayKey } from '../../ai/domain/slot.util';
import AppError from '../../builder/app-error';
import { recordAudit } from '../ai-audit-log/ai-audit-log.service';
import { TAiActor } from '../ai-audit-log/ai-audit-log.type';
import * as AiSettingRepository from '../ai-setting/ai-setting.repository';
import { assertWorkerOnline } from '../ai-setting/ai-setting.service';
import * as AiRunRepository from './ai-run.repository';

const HOUR = 60 * 60 * 1000;

export const getRun = async (id: string) => {
  const run = await AiRunRepository.findDetail(id);
  if (!run) throw new AppError(httpStatus.NOT_FOUND, 'Run not found');
  return run;
};

export const getRuns = async (query: Record<string, unknown>) =>
  await AiRunRepository.findPaginated(query);

// The worker picks it up within a few seconds, or when the run before it is done.
export const startRun = async (actor: TAiActor) => {
  const { enabled, limits, schedule } =
    await AiSettingRepository.findSettings();
  if (!enabled) {
    throw new AppError(
      httpStatus.CONFLICT,
      'AI automation is switched off. Switch it on first.',
    );
  }
  await assertWorkerOnline();

  const now = new Date();
  const recent = await AiRunRepository.countManualSince(
    new Date(now.getTime() - HOUR),
  );
  if (recent >= limits.run_now_per_hour) {
    throw new AppError(
      httpStatus.TOO_MANY_REQUESTS,
      `At most ${limits.run_now_per_hour} runs an hour can be started by hand`,
    );
  }

  const _id = new Types.ObjectId();
  const run = await AiRunRepository.create({
    _id,
    slot_key: `manual:${_id.toString()}`,
    day_key: dayKey(now, schedule.timezone),
    scheduled_at: now,
    trigger: 'manual',
    triggered_by: actor._id,
  });
  await recordAudit(actor, {
    action: 'ai-run.start',
    entity_type: 'ai-run',
    entity_id: run.id,
  });
  return await getRun(run.id);
};

export const cancelRun = async (actor: TAiActor, id: string) => {
  const run =
    (await AiRunRepository.cancelQueued(id, actor._id)) ??
    (await AiRunRepository.requestCancel(id, actor._id));
  if (!run) {
    await getRun(id);
    throw new AppError(httpStatus.CONFLICT, 'This run has already ended');
  }
  await recordAudit(actor, {
    action: 'ai-run.cancel',
    entity_type: 'ai-run',
    entity_id: id,
  });
  return await getRun(id);
};
