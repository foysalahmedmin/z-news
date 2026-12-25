import httpStatus from 'http-status';
import catchAsync from '../../utils/catch-async';
import sendResponse from '../../utils/send-response';
import * as AiCommandServices from './ai-command.service';

export const getCommand = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Command retrieved successfully',
    data: await AiCommandServices.getCommand(req.params.id),
  });
});
