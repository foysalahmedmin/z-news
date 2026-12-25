import express from 'express';
import auth from '../../middlewares/auth.middleware';
import validation from '../../middlewares/validation.middleware';
import { AI_READ_ROLES } from '../ai-audit-log/ai-audit-log.policy';
import * as AiCommandControllers from './ai-command.controller';
import * as AiCommandValidations from './ai-command.validator';

const router = express.Router();

router.get(
  '/:id',
  auth(...AI_READ_ROLES),
  validation(AiCommandValidations.commandOperationValidationSchema),
  AiCommandControllers.getCommand,
);

export default router;
