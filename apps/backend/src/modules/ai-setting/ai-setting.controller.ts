import httpStatus from 'http-status';
import catchAsync from '../../utils/catch-async';
import sendResponse from '../../utils/send-response';
import { actorOf } from '../ai-audit-log/ai-audit-log.util';
import * as AiSettingServices from './ai-setting.service';

export const getSetting = catchAsync(async (_req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'AI settings retrieved successfully',
    data: await AiSettingServices.getSetting(),
  });
});

export const updateSetting = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'AI settings updated successfully',
    data: await AiSettingServices.updateSetting(actorOf(req), req.body),
  });
});

export const emergencyStop = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'AI automation is stopped',
    data: await AiSettingServices.emergencyStop(actorOf(req), req.body.reason),
  });
});
