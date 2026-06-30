/**
 * TamperSense — Feature Extractor (Orchestrator)
 * 
 * Runs all engines on a document and combines outputs into a single
 * feature vector suitable for ML classification.
 * 
 * Architecture:
 *   PDF → OCR → [Metadata, Financial, Registry, Contradiction, Visual] → Feature Vector
 */

import { extractMetadataFeatures } from './metadataEngine.js';
import { extractFinancialFeatures } from './financialEngine.js';
import { extractRegistryFeatures } from './registryEngine.js';
import { extractContradictionFeatures } from './contradictionEngine.js';
import { extractVisualFeatures } from './visualEngine.js';
import { createEmptyFeatureVector, validateFeatureVector } from './featureSchema.js';

/**
 * Extract all features from a document.
 * @param {Buffer} fileBuffer
 * @param {string} filename
 * @param {boolean} isPDF
 * @returns {Object} { featureVector, engineDetails, allFindings, textData, visualData }
 */
export async function extractAllFeatures(fileBuffer, filename, isPDF) {
  // ── Step 1: Text Extraction (shared by Financial, Registry, Contradiction) ──
  console.log('  📝 Extracting text...');
  let extractedText = '';
  let tables = [];
  let ocrConfidence = 0;

  if (isPDF) {
    try {
      const pdfParse = (await import('pdf-parse')).default;
      const pdfData = await pdfParse(fileBuffer);
      extractedText = pdfData.text || '';
    } catch (e) {
      console.log('    ⚠️ PDF text extraction failed:', e.message);
    }
    // Fallback: raw buffer scan
    if (!extractedText || extractedText.length < 20) {
      extractedText = fileBuffer.toString('latin1').replace(/[^\x20-\x7E\n]/g, ' ');
    }
  }

  // Try OCR as supplement if text is short
  if (extractedText.length < 50) {
    try {
      const sharp = (await import('sharp')).default;
      const Tesseract = (await import('tesseract.js')).default;
      const imgBuf = await sharp(fileBuffer)
        .resize(1200, null, { withoutEnlargement: true })
        .png()
        .toBuffer()
        .catch(() => null);
      if (imgBuf) {
        const worker = await Tesseract.createWorker('eng');
        const { data } = await worker.recognize(imgBuf);
        await worker.terminate();
        if (data.text && data.text.length > extractedText.length) {
          extractedText = data.text;
          ocrConfidence = data.confidence || 0;
        }
      }
    } catch (e) { /* OCR optional */ }
  }

  // ── Step 2: Run all engines in parallel ──
  console.log('  🔧 Running feature extraction engines...');

  const [metadataResult, financialResult, registryResult, contradictionResult, visualResult] =
    await Promise.all([
      extractMetadataFeatures(fileBuffer)
        .then(r => { console.log('    ✅ Metadata Engine done'); return r; })
        .catch(err => {
          console.error('    ❌ Metadata Engine failed:', err.message);
          return { features: {}, details: { engine: 'metadata', flagReasons: [], error: err.message } };
        }),

      Promise.resolve(extractFinancialFeatures(extractedText))
        .then(r => { console.log('    ✅ Financial Engine done'); return r; }),

      Promise.resolve(extractRegistryFeatures(extractedText))
        .then(r => { console.log('    ✅ Registry Engine done'); return r; }),

      Promise.resolve(extractContradictionFeatures(extractedText))
        .then(r => { console.log('    ✅ Contradiction Engine done'); return r; }),

      extractVisualFeatures(fileBuffer, filename, isPDF)
        .then(r => { console.log('    ✅ Visual Engine done'); return r; })
        .catch(err => {
          console.error('    ❌ Visual Engine failed:', err.message);
          return { features: {}, details: { engine: 'visual', flagReasons: [], error: err.message }, metadata: {}, pageImages: [], elaImages: [] };
        })
    ]);

  // ── Step 3: Merge into single feature vector ──
  const featureVector = createEmptyFeatureVector();
  for (const result of [metadataResult, financialResult, registryResult, contradictionResult, visualResult]) {
    if (result.features) Object.assign(featureVector, result.features);
  }

  const validation = validateFeatureVector(featureVector);
  if (!validation.valid) console.warn('⚠️ Feature vector validation:', validation.errors);

  // ── Step 4: Collect details for explainability ──
  const engineDetails = {
    metadata: metadataResult.details,
    financial: financialResult.details,
    registry: registryResult.details,
    contradiction: contradictionResult.details,
    visual: visualResult.details
  };

  const allFindings = [];
  for (const [engineName, detail] of Object.entries(engineDetails)) {
    if (detail.flagReasons) {
      for (const reason of detail.flagReasons) {
        allFindings.push({ engine: engineName, finding: reason });
      }
    }
  }

  return {
    featureVector,
    engineDetails,
    allFindings,
    textData: {
      extractedText: extractedText.substring(0, 5000),
      tables,
      ocrConfidence
    },
    visualData: {
      metadata: visualResult.metadata || {},
      pageImages: visualResult.pageImages || [],
      elaImages: visualResult.elaImages || []
    }
  };
}
