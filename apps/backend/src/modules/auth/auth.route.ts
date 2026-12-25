import express from 'express';
import auth from '../../middlewares/auth.middleware';
import file from '../../middlewares/file.middleware';
import {
  authRateLimiter,
  forgetPasswordRateLimiter,
} from '../../middlewares/rate-limit.middleware';
import validation from '../../middlewares/validation.middleware';
import * as AuthControllers from './auth.controller';
import * as AuthValidations from './auth.validator';

const router = express.Router();

// Not limited per IP as strictly as the rest: every page a signed-in reader opens
// renews the session, and many phones share one address behind a mobile carrier.
router.post(
  '/refresh-token',
  validation(AuthValidations.refreshTokenValidationSchema),
  AuthControllers.refreshToken,
);

router.post('/logout', AuthControllers.logout);

router.use(authRateLimiter);

router.post(
  '/signin',
  validation(AuthValidations.signinValidationSchema),
  AuthControllers.signin,
);

router.post(
  '/google-login',
  validation(AuthValidations.googleLoginValidationSchema),
  AuthControllers.googleLogin,
);

router.post(
  '/signup',
  file({
    name: 'image',
    folder: '/users',
    size: 5_000_000,
    maxCount: 1,
    allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
  }),
  validation(AuthValidations.signupValidationSchema),
  AuthControllers.signup,
);

router.patch(
  '/change-password',
  auth('admin', 'editor', 'author', 'contributor', 'subscriber', 'user'),
  validation(AuthValidations.changePasswordValidationSchema),
  AuthControllers.changePassword,
);

router.post(
  '/forget-password',
  forgetPasswordRateLimiter,
  validation(AuthValidations.forgetPasswordValidationSchema),
  AuthControllers.forgetPassword,
);

router.patch(
  '/reset-password',
  validation(AuthValidations.resetPasswordValidationSchema),
  AuthControllers.resetPassword,
);

router.post(
  '/email-verification-source',
  auth('admin', 'editor', 'author', 'contributor', 'subscriber', 'user'),
  AuthControllers.emailVerificationSource,
);

router.post('/email-verification', AuthControllers.emailVerification);

router.post(
  '/logout-all',
  auth(
    'super-admin',
    'admin',
    'editor',
    'author',
    'contributor',
    'subscriber',
    'user',
  ),
  AuthControllers.logoutAllSessions,
);

const authRoutes = router;

export default authRoutes;
