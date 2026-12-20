import env from '../../config/env.js';
import ApiError from '../../utils/ApiError.js';
import { runGeminiScreening } from './providers/geminiProvider.js';

const PROVIDERS = {
  gemini: runGeminiScreening,
};

const toCleanString = (value, fallback = 'Not provided') => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed : fallback;
};

const toCleanStringArray = (value, maxItems = 40) => {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const result = [];

  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
      if (result.length >= maxItems) break;
    }
  }

  return result;
};

const clampScore = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.round(Math.max(0, Math.min(100, num)));
};

/**
 * Parses and strictly validates raw JSON output from any LLM provider
 * before persisting it to MongoDB.
 */
export const parseAndValidateScreeningResult = (rawText) => {
  let parsed;
  try {
    // Strip accidental markdown fences if a future provider wraps JSON in ```json ... ```
    const cleaned = String(rawText)
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/, '');
    parsed = JSON.parse(cleaned);
  } catch {
    throw new ApiError(502, 'AI provider returned malformed JSON. Please retry screening.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ApiError(502, 'AI provider returned an unexpected response structure.');
  }

  const rawBreakdown = Array.isArray(parsed.scoreBreakdown) ? parsed.scoreBreakdown : [];
  const scoreBreakdown = rawBreakdown
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      factor: toCleanString(item.factor, 'Job Requirement Factor'),
      score: clampScore(item.score) ?? 0,
      weight: clampScore(item.weight) ?? 0,
      rationale: toCleanString(item.rationale, 'Not provided'),
    }))
    .slice(0, 8);

  let matchScore = clampScore(parsed.matchScore);
  if (matchScore === null) {
    // Compute weighted fallback if model omitted top-level matchScore
    const totalWeight = scoreBreakdown.reduce((sum, item) => sum + item.weight, 0);
    if (totalWeight > 0) {
      matchScore = Math.round(
        scoreBreakdown.reduce((sum, item) => sum + item.score * item.weight, 0) / totalWeight
      );
    } else {
      throw new ApiError(502, 'AI provider response did not include a valid numeric matchScore.');
    }
  }

  return {
    candidateName: toCleanString(parsed.candidateName, 'Not provided'),
    candidateEmail: toCleanString(parsed.candidateEmail, 'Not provided'),
    matchScore,
    analysis: {
      skillsFound: toCleanStringArray(parsed.skillsFound, 60),
      matchingSkills: toCleanStringArray(parsed.matchingSkills, 40),
      missingSkills: toCleanStringArray(parsed.missingSkills, 40),
      education: toCleanString(parsed.education, 'Not provided'),
      experienceSummary: toCleanString(parsed.experienceSummary, 'Not provided'),
      relevantWorkExperience: toCleanStringArray(parsed.relevantWorkExperience, 20),
      strengths: toCleanStringArray(parsed.strengths, 15),
      areasForImprovement: toCleanStringArray(parsed.areasForImprovement, 15),
      scoreExplanation: toCleanString(
        parsed.scoreExplanation,
        'Estimated match score based on objective job requirement alignment.'
      ),
      scoreBreakdown,
    },
  };
};

/**
 * Provider-agnostic AI Resume Screening entrypoint.
 * Selects the active adapter based on AI_PROVIDER in environment variables.
 */
export const analyzeResumeWithAI = async (payload) => {
  const providerFn = PROVIDERS[env.aiProvider];
  if (!providerFn) {
    throw new ApiError(
      500,
      `Unsupported AI_PROVIDER "${env.aiProvider}". Supported providers: ${Object.keys(PROVIDERS).join(', ')}.`
    );
  }

  const { rawText, provider, model } = await providerFn(payload);
  const validated = parseAndValidateScreeningResult(rawText);

  return {
    ...validated,
    aiProvider: provider,
    aiModel: model,
  };
};
