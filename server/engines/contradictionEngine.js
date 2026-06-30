/**
 * TamperSense — Contradiction Engine
 * 
 * Simple NLP: detects contradictory terms, property type conflicts, draft markers.
 * Features: contradiction_detected, draft_watermark, property_type_conflict
 */

const CONTRADICTION_PAIRS = [
  ['secured', 'unsecured'],
  ['fixed rate', 'floating rate'],
  ['freehold', 'leasehold'],
  ['permanent', 'temporary'],
  ['irrevocable', 'revocable'],
  ['guaranteed', 'unguaranteed'],
  ['transferable', 'non-transferable']
];

const PROPERTY_CONFLICTS = [
  ['residential', 'commercial'],
  ['agricultural', 'industrial']
];

const DRAFT_MARKERS = [
  'draft', 'sample', 'specimen', 'not for official use',
  'template', 'example document', 'test document'
];

export function extractContradictionFeatures(extractedText) {
  const features = { contradiction_detected: 0, draft_watermark: 0, property_type_conflict: 0 };
  const details = { engine: 'contradiction', contradictionsFound: [], flagReasons: [] };

  if (!extractedText || extractedText.length < 20) return { features, details };

  const textLower = extractedText.toLowerCase();

  try {
    // Check 1: General contradictions
    for (const [termA, termB] of CONTRADICTION_PAIRS) {
      if (textLower.includes(termA) && textLower.includes(termB)) {
        features.contradiction_detected = 1;
        details.contradictionsFound.push([termA, termB]);
        details.flagReasons.push(`Contradictory terms: "${termA}" and "${termB}" both appear`);
      }
    }

    // Check 2: Property type conflicts
    for (const [typeA, typeB] of PROPERTY_CONFLICTS) {
      if (textLower.includes(typeA) && textLower.includes(typeB)) {
        features.property_type_conflict = 1;
        details.contradictionsFound.push([typeA, typeB]);
        details.flagReasons.push(`Property type conflict: "${typeA}" and "${typeB}" both appear`);
      }
    }

    // Check 3: Draft/sample watermarks
    for (const marker of DRAFT_MARKERS) {
      if (textLower.includes(marker)) {
        features.draft_watermark = 1;
        details.flagReasons.push(`Document contains "${marker}" marker`);
        break;
      }
    }
  } catch (error) {
    console.error('ContradictionEngine error:', error.message);
    details.error = error.message;
  }

  return { features, details };
}
