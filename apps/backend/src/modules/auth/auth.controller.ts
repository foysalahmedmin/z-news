import httpStatus from 'http-status';
import catchAsync from '../../utils/catch-async';
import sendResponse from '../../utils/send-response';
import * as AuthServices from './auth.service';

const COOKIE_NAME = 'refresh_token';
const COOKIE_MAX_AGE = 1000 * 60 * 60 * 24 * 365;
const IS_PROD = process.env.NODE_ENV === 'production';
// In production the site and the API are on different sites (e.g. separate *.vercel.app hosts),
// and a SameSite=Lax cookie is never sent on cross-site fetch, so refresh/logout would silently fail.
// CORS (credentials + explicit origins) still stops other sites from reading the refresh response.
const COOKIE_OPTIONS = {
  maxAge: COOKIE_MAX_AGE,
  httpOnly: true,
  secure: IS_PROD,
  sameSite: IS_PROD ? ('none' as const) : ('lax' as const),
};

export const signin = catchAsync(async (req, res) => {
  const { refresh_token, access_token, info } = await AuthServices.signin(
    req.body,
  );

  res.cookie(COOKIE_NAME, refresh_token, COOKIE_OPTIONS);

  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'User is singed in successfully!',
    data: {
      token: access_token,
      info: info,
    },
  });
});

export const googleLogin = catchAsync(async (req, res) => {
  const { id_token } = req.body;
  const { refresh_token, access_token, info } =
    await AuthServices.googleLogin(id_token);

  res.cookie(COOKIE_NAME, refresh_token, COOKIE_OPTIONS);

  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'User logged in via Google successfully!',
    data: {
      token: access_token,
      info: info,
    },
  });
});

export const signup = catchAsync(async (req, res) => {
  // Undefined when the request carries JSON instead of a form.
  const files = req.files as Record<string, Express.Multer.File[]> | undefined;
  const image = files?.image?.[0]?.filename || '';
  const payload = {
    ...req.body,
    role: 'user',
    image,
  };
  const { refresh_token, access_token, info } =
    await AuthServices.signup(payload);

  res.cookie(COOKIE_NAME, refresh_token, COOKIE_OPTIONS);

  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'User is singed in successfully!',
    data: {
      token: access_token,
      info: info,
    },
  });
});

export const refreshToken = catchAsync(async (req, res) => {
  const { refresh_token } = req.cookies;
  const { access_token, info } = await AuthServices.refreshToken(refresh_token);

  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Access token is retrieved successfully!',
    data: {
      token: access_token,
      info: info,
    },
  });
});

export const changePassword = catchAsync(async (req, res) => {
  const { refresh_token, access_token, info } =
    await AuthServices.changePassword(req.user, req.body);

  res.cookie(COOKIE_NAME, refresh_token, COOKIE_OPTIONS);

  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Password is changed successfully!',
    data: {
      token: access_token,
      info: info,
    },
  });
});

export const forgetPassword = catchAsync(async (req, res) => {
  const result = await AuthServices.forgetPassword(req.body);

  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Password reset link is sent successfully! Check your email.',
    data: result,
  });
});

export const resetPassword = catchAsync(async (req, res) => {
  const token = req.headers.authorization || '';
  const result = await AuthServices.resetPassword(req.body, token);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Password is reset successfully!',
    data: result,
  });
});

export const emailVerificationSource = catchAsync(async (req, res) => {
  const result = await AuthServices.emailVerificationSource(req.user);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Email verification link is sent successfully! Check your email.',
    data: result,
  });
});

export const emailVerification = catchAsync(async (req, res) => {
  const token = req.headers.authorization || '';
  const result = await AuthServices.emailVerification(token);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Email is verified successfully!',
    data: result,
  });
});

export const logout = catchAsync(async (req, res) => {
  const token =
    req.cookies?.[COOKIE_NAME] || (req.body?.refresh_token as string);
  if (token) {
    await AuthServices.logout(token);
  }
  res.clearCookie(COOKIE_NAME, COOKIE_OPTIONS);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Logged out successfully!',
    data: null,
  });
});

export const logoutAllSessions = catchAsync(async (req, res) => {
  await AuthServices.logoutAllSessions(req.user._id);
  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'All sessions have been invalidated successfully!',
    data: null,
  });
});
