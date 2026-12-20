import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import ApiError from '../utils/ApiError.js';

// Import internal parser module directly to avoid pdf-parse's debug self-test side effect in v1.1.1
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const MAX_EXTRACTED_CHARS = 24000;

/**
 * Verifies PDF magic bytes (%PDF-) so renamed non-PDF files cannot bypass Multer MIME checks.
 */
export const verifyPdfSignature = async (filePath) => {
  const handle = await fs.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(5);
    await handle.read(buffer, 0, 5, 0);
    return buffer.toString('ascii') === '%PDF-';
  } finally {
    await handle.close();
  }
};

/**
 * Validates and extracts readable text from an uploaded PDF file.
 * Deletes nothing on success; throws ApiError on corrupt or image-only PDFs.
 */
export const extractTextFromPdf = async (filePath) => {
  const isPdf = await verifyPdfSignature(filePath);
  if (!isPdf) {
    throw new ApiError(400, 'The uploaded file is not a valid PDF document.');
  }

  const dataBuffer = await fs.readFile(filePath);
  // Copy into a standalone Uint8Array to avoid pdf.js pooled-Buffer offset issues in Node 22
  const pdfBytes = new Uint8Array(dataBuffer);
  let parsed;
  try {
    parsed = await pdfParse(pdfBytes);
  } catch {
    throw new ApiError(
      400,
      'Could not parse the uploaded PDF file. It may be corrupted or password-protected.'
    );
  }

  const cleanedText = String(parsed.text || '')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (cleanedText.length < 30) {
    throw new ApiError(
      400,
      'Could not extract enough readable text from this PDF. Please upload a text-based PDF (not a scanned image).'
    );
  }

  return cleanedText.slice(0, MAX_EXTRACTED_CHARS);
};

/**
 * Safely deletes a stored resume file from disk if it exists.
 */
export const removeFileSafely = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.warn('[pdfService] Could not remove file:', filePath, err.message);
    }
  }
};
