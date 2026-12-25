import { MongoServerError } from 'mongodb';
import { TErrorResponse, TErrorSources } from '../types/error-response.type';

const handleDuplicateError = (err: MongoServerError): TErrorResponse => {
  const sources: TErrorSources = Object.entries(err.keyValue ?? {}).map(
    ([key, value]) => ({
      path: key,
      message: `${value} already exists`,
    }),
  );

  return {
    status: 400,
    // The first field is the one that clashed: "This name is already in use".
    message: `This ${String(sources[0]?.path ?? 'record').replace(/_/g, ' ')} is already in use`,
    sources,
  };
};

export default handleDuplicateError;
