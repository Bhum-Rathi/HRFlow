import path from 'node:path';
import fs from 'node:fs';
import ResumeScreening from '../models/ResumeScreening.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  assertObjectId,
  escapeRegex,
  requireFields,
} from '../middleware/validateMiddleware.js';
import { RESUMES_UPLOAD_DIR } from '../middleware/uploadMiddleware.js';
import { extractTextFromPdf, removeFileSafely } from '../services/pdfService.js';
import { analyzeResumeWithAI } from '../services/ai/aiService.js';

const parseSkillsInput = (rawSkills) => {
  if (Array.isArray(rawSkills)) {
    return rawSkills.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof rawSkills === 'string') {
    return rawSkills
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

const resolveStoredPathSafely = (storedFileName) => {
  const safeBaseName = path.basename(storedFileName);
  const resolved = path.resolve(RESUMES_UPLOAD_DIR, safeBaseName);
  if (!resolved.startsWith(RESUMES_UPLOAD_DIR + path.sep)) {
    throw new ApiError(400, 'Invalid resume file reference.');
  }
  return resolved;
};

/**
 * @desc    Upload PDF resume, extract text, analyze via AI service, validate & save
 * @route   POST /api/v1/resume-screenings
 * @access  HR
 */
export const createResumeScreening = asyncHandler(async (req, res) => {
  const uploadedFile = req.file;

  if (!uploadedFile) {
    throw new ApiError(400, 'Please upload a candidate resume in PDF format.');
  }

  try {
    requireFields(req.body, ['jobTitle', 'jobDescription']);

    const jobTitle = String(req.body.jobTitle).trim();
    const jobDescription = String(req.body.jobDescription).trim();
    const requiredSkills = parseSkillsInput(req.body.requiredSkills);
    const minExperienceYears = Number(req.body.minExperienceYears ?? 0);

    if (jobTitle.length < 2) {
      throw new ApiError(400, 'Job title must be at least 2 characters.');
    }
    if (jobDescription.length < 20) {
      throw new ApiError(400, 'Please provide a meaningful job description (at least 20 characters).');
    }
    if (!Number.isFinite(minExperienceYears) || minExperienceYears < 0 || minExperienceYears > 50) {
      throw new ApiError(400, 'Minimum experience must be a valid number between 0 and 50.');
    }

    // 1. Validate PDF signature & extract readable text
    const extractedText = await extractTextFromPdf(uploadedFile.path);

    // 2. Analyze via pluggable AI service & validate JSON output
    const aiResult = await analyzeResumeWithAI({
      resumeText: extractedText,
      jobTitle,
      jobDescription,
      requiredSkills,
      minExperienceYears,
    });

    // 3. Calculate extracted text retention expiration timestamp
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.screeningRetentionDays);

    // 4. Persist structured record in MongoDB
    const screening = await ResumeScreening.create({
      screenedBy: req.user._id,
      candidateName: aiResult.candidateName,
      candidateEmail: aiResult.candidateEmail,
      originalFileName: uploadedFile.originalname,
      storedFileName: uploadedFile.filename,
      fileSizeBytes: uploadedFile.size,
      jobTitle,
      jobDescription,
      requiredSkills,
      minExperienceYears,
      extractedText,
      extractedTextExpiresAt: expiresAt,
      analysis: aiResult.analysis,
      matchScore: aiResult.matchScore,
      aiProvider: aiResult.aiProvider,
      aiModel: aiResult.aiModel,
      screenedAt: new Date(),
    });

    const populated = await ResumeScreening.findById(screening._id).populate(
      'screenedBy',
      'name email'
    );

    sendSuccess(res, 201, 'Resume screened successfully.', populated);
  } catch (err) {
    // Clean up orphaned uploaded file if validation, extraction, or AI call fails
    await removeFileSafely(uploadedFile.path);
    throw err;
  }
});

/**
 * @desc    List screening history with candidate search & jobTitle filter
 * @route   GET /api/v1/resume-screenings
 * @access  HR
 */
export const getResumeScreenings = asyncHandler(async (req, res) => {
  const { search = '', jobTitle = '' } = req.query;
  const filter = {};

  if (search.trim()) {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ candidateName: safeRegex }, { candidateEmail: safeRegex }, { originalFileName: safeRegex }];
  }

  if (jobTitle.trim()) {
    filter.jobTitle = new RegExp(escapeRegex(jobTitle.trim()), 'i');
  }

  const [records, distinctJobTitles] = await Promise.all([
    ResumeScreening.find(filter)
      .populate('screenedBy', 'name email')
      .sort({ screenedAt: -1 })
      .limit(200),
    ResumeScreening.distinct('jobTitle'),
  ]);

  sendSuccess(res, 200, 'Resume screening history retrieved.', {
    records,
    jobTitles: distinctJobTitles.sort(),
  });
});

/**
 * @desc    Get individual screening report
 * @route   GET /api/v1/resume-screenings/:id
 * @access  HR
 */
export const getResumeScreeningById = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'screening ID');

  const screening = await ResumeScreening.findById(req.params.id).populate(
    'screenedBy',
    'name email'
  );

  if (!screening) {
    throw new ApiError(404, 'Resume screening record not found.');
  }

  sendSuccess(res, 200, 'Screening report retrieved.', screening);
});

/**
 * @desc    Authenticated HR-only PDF download/preview (never exposed via express.static)
 * @route   GET /api/v1/resume-screenings/:id/file
 * @access  HR
 */
export const downloadScreeningResume = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'screening ID');

  const screening = await ResumeScreening.findById(req.params.id).select('+storedFileName');
  if (!screening) {
    throw new ApiError(404, 'Resume screening record not found.');
  }

  const fullPath = resolveStoredPathSafely(screening.storedFileName);
  if (!fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Original resume PDF file is no longer available on disk.');
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${encodeURIComponent(screening.originalFileName)}"`
  );
  res.sendFile(fullPath);
});

/**
 * @desc    Delete screening record and remove associated PDF from disk
 * @route   DELETE /api/v1/resume-screenings/:id
 * @access  HR
 */
export const deleteResumeScreening = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'screening ID');

  const screening = await ResumeScreening.findById(req.params.id).select('+storedFileName');
  if (!screening) {
    throw new ApiError(404, 'Resume screening record not found.');
  }

  const filePath = resolveStoredPathSafely(screening.storedFileName);
  await screening.deleteOne();
  await removeFileSafely(filePath);

  sendSuccess(res, 200, 'Resume screening record deleted successfully.');
});
