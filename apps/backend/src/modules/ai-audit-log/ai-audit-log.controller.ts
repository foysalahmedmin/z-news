import httpStatus from 'http-status';
import catchAsync from '../../utils/catch-async';
import sendResponse from '../../utils/send-response';
import * as AiAuditLogServices from './ai-audit-log.service';

export const getAuditLogs = catchAsync(async (req, res) => {
  const { data, meta } = await AiAuditLogServices.getAuditLogs(req.query);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Audit log retrieved successfully',
    meta,
    data,
  });
});
