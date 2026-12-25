import { AiSetting, AiWorkerState } from './ai-setting.model';
import { TAiSettingDocument, TAiWorkerState } from './ai-setting.type';

const GLOBAL = { key: 'global' } as const;
const WORKER = { key: 'worker' } as const;

// The first reader creates the document with the defaults.
export const findSettings = async (): Promise<TAiSettingDocument> =>
  (await AiSetting.findOne(GLOBAL)) ??
  (await AiSetting.findOneAndUpdate(GLOBAL, {}, { upsert: true, new: true }));

// `fields` uses dotted names. Null when someone else changed the settings meanwhile.
export const updateSettings = async (
  fields: Record<string, unknown>,
  version?: number,
): Promise<TAiSettingDocument | null> =>
  await AiSetting.findOneAndUpdate(
    { ...GLOBAL, ...(version !== undefined && { version }) },
    { $set: fields, $inc: { version: 1 } },
    { new: true, runValidators: true },
  );

export const findWorkerState = async (): Promise<TAiWorkerState | null> =>
  await AiWorkerState.findOne(WORKER).lean();

export const updateWorkerState = async (
  fields: Partial<TAiWorkerState>,
): Promise<void> => {
  await AiWorkerState.updateOne(WORKER, { $set: fields }, { upsert: true });
};
