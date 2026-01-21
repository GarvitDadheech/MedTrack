import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import db from './config/database';
import logger from './utils/logger';
import env from './config/env';
import apiRoutes from './api/routes';
import { errorHandler } from './middleware/error.middleware';
import { MissedDoseJob } from './jobs/missed-dose.job';

// Ensure unbuffered output for Docker
process.stdout.setEncoding('utf8');
process.stderr.setEncoding('utf8');

const app: Application = express();

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN,
    credentials: true,
  })
);

// Request logging middleware
app.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
  const start = Date.now();
  
  // Log incoming request with data
  const requestData: any = {
    method: req.method,
    path: req.path,
    ip: req.ip,
  };
  
  // Include request body for POST/PUT requests (excluding sensitive data)
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.body) {
    const bodyCopy = { ...req.body };
    // Remove sensitive fields if present
    if (bodyCopy.password) delete bodyCopy.password;
    if (bodyCopy.token) delete bodyCopy.token;
    requestData.body = bodyCopy;
  }
  
  // Include query parameters
  if (Object.keys(req.query).length > 0) {
    requestData.query = req.query;
  }
  
  logger.info('API Request', requestData);
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('API Response', {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
    });
  });
  next();
});

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req: express.Request, res: express.Response) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/api', apiRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
const startServer = async () => {
  try {
    // Connect to database
    await db.connect();

    // Start missed dose detection job
    const missedDoseJob = new MissedDoseJob();
    missedDoseJob.start();

    // Start server
    app.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  await db.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT signal received: closing HTTP server');
  await db.close();
  process.exit(0);
});

startServer();
