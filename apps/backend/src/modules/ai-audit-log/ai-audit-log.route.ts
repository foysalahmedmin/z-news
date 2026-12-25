import express from 'express';
import auth from '../../middlewares/auth.middleware';
import validation from '../../middlewares/validation.middleware';
import * as AiAuditLogControllers from './ai-audit-log.controller';
import { AI_ADMIN_ROLES } from './ai-audit-log.policy';
import * as AiAuditLogValidations from './ai-audit-log.validator';

const router = express.Router();

router.get(
  '/',
  auth(...AI_ADMIN_ROLES),
  validation(AiAuditLogValidations.getAuditLogsValidationSchema),
  AiAuditLogControllers.getAuditLogs,
);

export default router;
