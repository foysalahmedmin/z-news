import express from 'express';
import auth from '../../middlewares/auth.middleware';
import validation from '../../middlewares/validation.middleware';
import {
  AI_ADMIN_ROLES,
  AI_READ_ROLES,
} from '../ai-audit-log/ai-audit-log.policy';
import * as AiRunControllers from './ai-run.controller';
import * as AiRunValidations from './ai-run.validator';

const router = express.Router();

router.get(
  '/',
  auth(...AI_READ_ROLES),
  validation(AiRunValidations.getRunsValidationSchema),
  AiRunControllers.getRuns,
);

router.get(
  '/:id',
  auth(...AI_READ_ROLES),
  validation(AiRunValidations.runOperationValidationSchema),
  AiRunControllers.getRun,
);

router.post('/', auth(...AI_ADMIN_ROLES), AiRunControllers.startRun);

router.post(
  '/:id/cancel',
  auth(...AI_ADMIN_ROLES),
  validation(AiRunValidations.runOperationValidationSchema),
  AiRunControllers.cancelRun,
);

export default router;
