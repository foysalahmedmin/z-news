import express from 'express';
import auth from '../../middlewares/auth.middleware';
import { aiCommandRateLimiter } from '../../middlewares/rate-limit.middleware';
import validation from '../../middlewares/validation.middleware';
import {
  AI_ADMIN_ROLES,
  AI_READ_ROLES,
} from '../ai-audit-log/ai-audit-log.policy';
import * as AiSourceControllers from './ai-source.controller';
import * as AiSourceValidations from './ai-source.validator';

const router = express.Router();

// GET
router.get(
  '/',
  auth(...AI_READ_ROLES),
  validation(AiSourceValidations.getSourcesValidationSchema),
  AiSourceControllers.getSources,
);

router.get(
  '/:id',
  auth(...AI_READ_ROLES),
  validation(AiSourceValidations.sourceOperationValidationSchema),
  AiSourceControllers.getSource,
);

// POST
router.post(
  '/',
  auth(...AI_ADMIN_ROLES),
  validation(AiSourceValidations.createSourceValidationSchema),
  AiSourceControllers.createSource,
);

router.post(
  '/test',
  auth(...AI_ADMIN_ROLES),
  aiCommandRateLimiter,
  validation(AiSourceValidations.testSourceValidationSchema),
  AiSourceControllers.testSourceConfig,
);

router.post(
  '/:id/test',
  auth(...AI_ADMIN_ROLES),
  aiCommandRateLimiter,
  validation(AiSourceValidations.sourceOperationValidationSchema),
  AiSourceControllers.testSource,
);

router.post(
  '/:id/terms',
  auth(...AI_ADMIN_ROLES),
  validation(AiSourceValidations.reviewTermsValidationSchema),
  AiSourceControllers.reviewTerms,
);

router.post(
  '/:id/restore',
  auth(...AI_ADMIN_ROLES),
  validation(AiSourceValidations.sourceOperationValidationSchema),
  AiSourceControllers.restoreSource,
);

// PATCH
router.patch(
  '/:id',
  auth(...AI_ADMIN_ROLES),
  validation(AiSourceValidations.updateSourceValidationSchema),
  AiSourceControllers.updateSource,
);

// DELETE
router.delete(
  '/:id/permanent',
  auth(...AI_ADMIN_ROLES),
  validation(AiSourceValidations.sourceOperationValidationSchema),
  AiSourceControllers.deleteSourcePermanent,
);

router.delete(
  '/:id',
  auth(...AI_ADMIN_ROLES),
  validation(AiSourceValidations.sourceOperationValidationSchema),
  AiSourceControllers.deleteSource,
);

export default router;
