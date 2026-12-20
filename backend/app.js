import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import env from './config/env.js';
import { getDatabaseStatus } from './config/db.js';
import { sendSuccess } from './utils/apiResponse.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import leaveRoutes from './routes/leaveRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import resumeScreeningRoutes from './routes/resumeScreeningRoutes.js';

const app = express();

// Security HTTP headers
app.use(helmet());

// Restrict CORS to the configured frontend origin(s)
const allowedOrigins = env.clientUrl
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (Postman, curl) with no Origin header
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again later.',
  },
});

app.use('/api', apiLimiter);

// Body parsers (never expose uploaded resumes via express.static)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check endpoint
app.get('/api/v1/health', (_req, res) => {
  sendSuccess(res, 200, 'HRFlow API is running.', {
    service: 'hrflow-backend',
    environment: env.nodeEnv,
    timezone: env.appTimezone,
    database: getDatabaseStatus(),
    aiProvider: env.aiProvider,
    aiProviderConfigured: Boolean(env.aiApiKey),
    timestamp: new Date().toISOString(),
  });
});

// Mount feature routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/employees', employeeRoutes);
app.use('/api/v1/departments', departmentRoutes);
app.use('/api/v1/leaves', leaveRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
app.use('/api/v1/resume-screenings', resumeScreeningRoutes);

// 404 & centralized error handler (must be registered last)
app.use(notFound);
app.use(errorHandler);

export default app;
