import { AiCommand } from './ai-command.model';
import { TAiCommand, TAiCommandDocument } from './ai-command.type';

export const create = async (
  data: Pick<TAiCommand, 'type' | 'payload' | 'requested_by'>,
): Promise<TAiCommandDocument> => await AiCommand.create(data);

export const findById = async (id: string) =>
  await AiCommand.findById(id)
    .select('type status attempts result error created_at finished_at')
    .lean();
