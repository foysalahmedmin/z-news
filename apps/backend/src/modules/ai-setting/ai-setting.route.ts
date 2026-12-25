import express from 'express';
import auth from '../../middlewares/auth.middleware';
import validation from '../../middlewares/validation.middleware';
import {
  AI_ADMIN_ROLES,
  AI_READ_ROLES,
} from '../ai-audit-log/ai-audit-log.policy';
import * as AiSettingControllers from './ai-setting.controller';
import * as AiSettingValidations from './ai-setting.validator';

const router = express.Router();

router.get('/', auth(...AI_READ_ROLES), AiSettingControllers.getSetting);

router.patch(
  '/',
  auth(...AI_ADMIN_ROLES),
  validation(AiSettingValidations.updateSettingValidationSchema),
  AiSettingControllers.updateSetting,
);

router.post(
  '/stop',
  auth(...AI_ADMIN_ROLES),
  validation(AiSettingValidations.stopValidationSchema),
  AiSettingControllers.emergencyStop,
);

export default router;
