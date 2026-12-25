import httpStatus from 'http-status';
import AppError from '../../builder/app-error';
import * as AiCommandRepository from './ai-command.repository';

export const getCommand = async (id: string) => {
  const command = await AiCommandRepository.findById(id);
  if (!command) throw new AppError(httpStatus.NOT_FOUND, 'Command not found');
  return command;
};
