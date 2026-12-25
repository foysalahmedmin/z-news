import httpStatus from 'http-status';
import catchAsync from '../../utils/catch-async';
import sendResponse from '../../utils/send-response';
import { actorOf } from '../ai-audit-log/ai-audit-log.util';
import * as AiRunServices from './ai-run.service';

export const getRun = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Run retrieved successfully',
    data: await AiRunServices.getRun(req.params.id),
  });
});

export const getRuns = catchAsync(async (req, res) => {
  const { data, meta } = await AiRunServices.getRuns(req.query);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Runs retrieved successfully',
    meta,
    data,
  });
});

export const startRun = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.ACCEPTED,
    success: true,
    message: 'Run is queued',
    data: await AiRunServices.startRun(actorOf(req)),
  });
});

export const cancelRun = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.ACCEPTED,
    success: true,
    message: 'Run is being cancelled',
    data: await AiRunServices.cancelRun(actorOf(req), req.params.id),
  });
});
