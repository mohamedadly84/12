import express from 'express';
import { env } from './config/env';
import apiRouter from './routes';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'OK',
    app: 'Treasury Management System Central Backend API',
    version: '1.1.0-stable',
    timestamp: new Date().toISOString(),
  });
});

// Mount /api/v1 Router
app.use('/api/v1', apiRouter);

// Global Error Handler
app.use(errorHandler);
