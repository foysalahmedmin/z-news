import httpStatus from 'http-status';
import catchAsync from '../../utils/catch-async';
import sendResponse from '../../utils/send-response';
import { actorOf } from '../ai-audit-log/ai-audit-log.util';
import * as AiSourceServices from './ai-source.service';

export const createSource = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.CREATED,
    success: true,
    message: 'Source created successfully',
    data: await AiSourceServices.createSource(actorOf(req), req.body),
  });
});

export const getSource = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Source retrieved successfully',
    data: await AiSourceServices.getSource(req.params.id),
  });
});

export const getSources = catchAsync(async (req, res) => {
  const { data, meta } = await AiSourceServices.getSources(req.query);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Sources retrieved successfully',
    meta,
    data,
  });
});

export const updateSource = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Source updated successfully',
    data: await AiSourceServices.updateSource(
      actorOf(req),
      req.params.id,
      req.body,
    ),
  });
});

export const reviewTerms = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Terms review saved successfully',
    data: await AiSourceServices.reviewTerms(
      actorOf(req),
      req.params.id,
      req.body.note,
    ),
  });
});

export const deleteSource = catchAsync(async (req, res) => {
  await AiSourceServices.deleteSource(actorOf(req), req.params.id);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Source soft deleted successfully',
    data: null,
  });
});

export const deleteSourcePermanent = catchAsync(async (req, res) => {
  await AiSourceServices.deleteSourcePermanent(actorOf(req), req.params.id);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Source permanently deleted successfully',
    data: null,
  });
});

export const restoreSource = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Source restored successfully',
    data: await AiSourceServices.restoreSource(actorOf(req), req.params.id),
  });
});

export const testSourceConfig = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.ACCEPTED,
    success: true,
    message: 'Test fetch requested',
    data: await AiSourceServices.testSourceConfig(actorOf(req), req.body),
  });
});

export const testSource = catchAsync(async (req, res) => {
  sendResponse(res, {
    status: httpStatus.ACCEPTED,
    success: true,
    message: 'Test fetch requested',
    data: await AiSourceServices.testSource(actorOf(req), req.params.id),
  });
});
