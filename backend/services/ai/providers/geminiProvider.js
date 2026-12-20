import { GoogleGenAI, Type } from '@google/genai';
import env from '../../../config/env.js';
import ApiError from '../../../utils/ApiError.js';
import { SCREENING_SYSTEM_INSTRUCTION, buildScreeningUserPrompt } from '../prompts.js';

const SCREENING_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    candidateName: { type: Type.STRING },
    candidateEmail: { type: Type.STRING },
    skillsFound: { type: Type.ARRAY, items: { type: Type.STRING } },
    matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
    education: { type: Type.STRING },
    experienceSummary: { type: Type.STRING },
    relevantWorkExperience: { type: Type.ARRAY, items: { type: Type.STRING } },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    areasForImprovement: { type: Type.ARRAY, items: { type: Type.STRING } },
    matchScore: { type: Type.NUMBER },
    scoreExplanation: { type: Type.STRING },
    scoreBreakdown: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          factor: { type: Type.STRING },
          score: { type: Type.NUMBER },
          weight: { type: Type.NUMBER },
          rationale: { type: Type.STRING },
        },
        required: ['factor', 'score', 'weight', 'rationale'],
      },
    },
  },
  required: [
    'candidateName',
    'candidateEmail',
    'skillsFound',
    'matchingSkills',
    'missingSkills',
    'education',
    'experienceSummary',
    'relevantWorkExperience',
    'strengths',
    'areasForImprovement',
    'matchScore',
    'scoreExplanation',
    'scoreBreakdown',
  ],
};

/**
 * Google Gemini provider adapter using the official @google/genai SDK.
 * Swap or add sibling adapters (e.g., openaiProvider.js) without touching controllers.
 */
export const runGeminiScreening = async (payload) => {
  if (!env.aiApiKey) {
    throw new ApiError(
      503,
      'AI screening service is not configured. Please set AI_API_KEY in backend/.env.'
    );
  }

  const ai = new GoogleGenAI({ apiKey: env.aiApiKey });
  const prompt = buildScreeningUserPrompt(payload);

  try {
    const response = await ai.models.generateContent({
      model: env.aiModel,
      contents: prompt,
      config: {
        systemInstruction: SCREENING_SYSTEM_INSTRUCTION,
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseJsonSchema: SCREENING_RESPONSE_SCHEMA,
      },
    });

    const rawText = response?.text;
    if (!rawText || typeof rawText !== 'string') {
      throw new ApiError(502, 'AI provider returned an empty response.');
    }

    return {
      rawText,
      provider: 'gemini',
      model: env.aiModel,
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;

    const status = err?.status || err?.code;
    const message = String(err?.message || '');

    if (status === 429 || /rate limit|quota|resource_exhausted/i.test(message)) {
      throw new ApiError(
        429,
        'AI screening rate limit or quota reached. Please wait a moment and try again.'
      );
    }

    if (status === 401 || status === 403 || /api key|unauthorized|permission/i.test(message)) {
      throw new ApiError(
        502,
        'AI provider rejected the configured API key. Verify AI_API_KEY in backend/.env.'
      );
    }

    throw new ApiError(502, `AI provider request failed: ${message || 'Unknown error'}`);
  }
};
