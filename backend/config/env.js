import dotenv from 'dotenv';

dotenv.config();

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const isValidTimezone = (tz) => {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const rawTimezone = process.env.APP_TIMEZONE || 'Asia/Kolkata';

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: parsePositiveInt(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  appTimezone: isValidTimezone(rawTimezone) ? rawTimezone : 'UTC',

  mongoUri: process.env.MONGO_URI || '',

  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  aiProvider: (process.env.AI_PROVIDER || 'gemini').toLowerCase(),
  aiApiKey: process.env.AI_API_KEY || '',
  aiModel: process.env.AI_MODEL || 'gemini-2.5-flash',

  maxResumeSizeMb: parsePositiveInt(process.env.MAX_RESUME_SIZE_MB, 5),
  screeningRetentionDays: parsePositiveInt(process.env.SCREENING_RETENTION_DAYS, 90),

  seedHrName: process.env.SEED_HR_NAME || 'HR Administrator',
  seedHrEmail: process.env.SEED_HR_EMAIL || 'hr@hrflow.local',
  seedHrPassword: process.env.SEED_HR_PASSWORD || '',
});

/**
 * Validates required environment variables before booting the API server.
 * AI_API_KEY is checked at screening time so non-AI HR modules still run
 * cleanly before an AI key is configured.
 */
export const validateEnv = () => {
  const missing = [];

  if (!env.mongoUri) missing.push('MONGO_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Copy backend/.env.example to backend/.env and fill them in.`
    );
  }

  if (env.isProduction && env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production.');
  }

  if (!isValidTimezone(rawTimezone)) {
    console.warn(
      `[config] Invalid APP_TIMEZONE "${rawTimezone}". Falling back to "UTC".`
    );
  }

  if (!env.aiApiKey) {
    console.warn(
      '[config] AI_API_KEY is not set. AI Resume Screening requests will fail until configured.'
    );
  }
};

export default env;
