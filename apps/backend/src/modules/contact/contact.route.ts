import express from 'express';
import { contactRateLimiter } from '../../middlewares/rate-limit.middleware';
import validation from '../../middlewares/validation.middleware';
import { ContactController } from './contact.controller';
import { ContactValidation } from './contact.validator';

const router = express.Router();

// POST
router.post(
  '/',
  contactRateLimiter,
  validation(ContactValidation.submitContactSchema),
  ContactController.submitContact,
);

const ContactRoutes = router;

export default ContactRoutes;
