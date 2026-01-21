import winston from 'winston';
import env from '../config/env';

const { combine, timestamp, errors, json, colorize, printf } = winston.format;

const logFormat = printf(({ level, message, timestamp, ...metadata }: any) => {
  let msg = `${timestamp} [${level}]: ${message}`;
  if (Object.keys(metadata).length > 0) {
    msg += ` ${JSON.stringify(metadata)}`;
  }
  return msg;
});

const logger = winston.createLogger({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    json()
  ),
  defaultMeta: { service: 'medtrack-server' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: combine(colorize(), timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), logFormat),
      handleExceptions: true,
      handleRejections: true,
    }),
  ],
  // Ensure logs are flushed immediately
  exitOnError: false,
});

// Ensure console output is not buffered
if (process.stdout.isTTY === false) {
  process.stdout.write = ((originalWrite) => {
    return function (chunk: any, encoding?: any, callback?: any) {
      originalWrite.call(process.stdout, chunk, encoding, callback);
      if (callback) callback();
    };
  })(process.stdout.write);
}

export default logger;
