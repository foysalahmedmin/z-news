/* eslint-disable no-console */
import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import config from '../config/env';
import AppError from '../builder/app-error';
import handleCastError from '../errors/handle-cast-error';
import handleDuplicateError from '../errors/handle-duplicate-error';
import handleValidationError from '../errors/handle-validation-error';
import handleZodError from '../errors/handle-zod-error';
import { TErrorSources } from '../types/error-response.type';

const error: ErrorRequestHandler = (error, _req, res, _next) => {
  const isDevelopment = config.node_env === 'development';
  let status = 500;
  let message = 'Something went wrong!';
  let sources: TErrorSources = [
    {
      path: '',
      message: 'Something went wrong',
    },
  ];

  if (error instanceof ZodError) {
    const simplifiedError = handleZodError(error);
    status = simplifiedError?.status;
    message = simplifiedError?.message;
    sources = simplifiedError?.sources;
  } else if (error?.name === 'ValidationError') {
    const simplifiedError = handleValidationError(error);
    status = simplifiedError?.status;
    message = simplifiedError?.message;
    sources = simplifiedError?.sources;
  } else if (error?.name === 'CastError') {
    const simplifiedError = handleCastError(error);
    status = simplifiedError?.status;
    message = simplifiedError?.message;
    sources = simplifiedError?.sources;
  } else if (error?.code === 11000) {
    const simplifiedError = handleDuplicateError(error);
    status = simplifiedError?.status;
    message = simplifiedError?.message;
    sources = simplifiedError?.sources;
  } else if (error instanceof AppError) {
    status = error?.status;
    message = error.message;
    sources = [
      {
        path: '',
        message: error?.message,
      },
    ];
  } else if (error?.expose || (error instanceof Error && isDevelopment)) {
    // `expose` marks what Express' own parts allow the client to read, such as a
    // body that is not JSON (400) or too large (413).
    status = error.expose ? error.status : status;
    message = error.message;
    sources = [
      {
        path: '',
        message: error?.message,
      },
    ];
  }

  if (status >= 500) console.error(error);

  res.status(status).json({
    success: false,
    status,
    message,
    sources,
    error: isDevelopment ? error : null,
    stack: isDevelopment ? error?.stack : null,
  });
  return;
};

export default error;
