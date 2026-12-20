import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const RESUMES_UPLOAD_DIR = path.resolve(__dirname, '../uploads/resumes');

// Ensure upload directory exists on startup
fs.mkdirSync(RESUMES_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, RESUMES_UPLOAD_DIR);
  },
  filename: (_req, _file, cb) => {
    // Use random UUID filename to prevent path traversal and collisions
    cb(null, `${crypto.randomUUID()}.pdf`);
  },
});

const fileFilter = (_req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname || '').toLowerCase() === '.pdf';

  if (!isPdfMime || !isPdfExt) {
    return cb(new ApiError(400, 'Only valid PDF (.pdf) resume files are allowed.'));
  }

  return cb(null, true);
};

export const uploadResumePdf = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxResumeSizeMb * 1024 * 1024,
    files: 1,
  },
});
