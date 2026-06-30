/**
 * TamperSense — Metadata Engine
 * 
 * Analyzes PDF structural metadata for tampering indicators.
 * Outputs structured binary features — NO free-text findings.
 * 
 * Features: creation_after_modification, producer_suspicious,
 *           multiple_page_sizes, missing_metadata, future_dates
 */

import { extractPdfMetadata } from '../utils/pdfProcessor.js';

const SUSPICIOUS_PRODUCERS = [
  'pdftk', 'itext', 'itextsharp', 'nitro', 'foxit phantompdf',
  'pdf-shuffler', 'pdfill', 'sejda', 'smallpdf', 'pdf24',
  'pdf editor', 'pdf manipulat', 'inkscape', 'gimp'
];

export async function extractMetadataFeatures(fileBuffer) {
  const features = {
    creation_after_modification: 0,
    producer_suspicious: 0,
    multiple_page_sizes: 0,
    missing_metadata: 0,
    future_dates: 0
  };
  const details = { engine: 'metadata', rawMetadata: {}, flagReasons: [] };

  try {
    const metadata = await extractPdfMetadata(fileBuffer);
    details.rawMetadata = metadata;

    // Check 1: Creation date after modification date
    if (metadata.creationDate && metadata.modificationDate) {
      const created = new Date(metadata.creationDate);
      const modified = new Date(metadata.modificationDate);
      if (created > modified) {
        features.creation_after_modification = 1;
        details.flagReasons.push(
          `Creation date (${metadata.creationDate}) is after modification date (${metadata.modificationDate})`
        );
      }
    }

    // Check 2: Suspicious producer software
    const producer = (metadata.producer || '').toLowerCase();
    for (const suspect of SUSPICIOUS_PRODUCERS) {
      if (producer.includes(suspect)) {
        features.producer_suspicious = 1;
        details.flagReasons.push(`Producer "${metadata.producer}" matches manipulation tool "${suspect}"`);
        break;
      }
    }

    // Check 3: Multiple page sizes
    if (metadata.pageSizes && metadata.pageSizes.length > 1) {
      const first = `${metadata.pageSizes[0].width}x${metadata.pageSizes[0].height}`;
      const hasVariation = metadata.pageSizes.some(ps => `${ps.width}x${ps.height}` !== first);
      if (hasVariation) {
        features.multiple_page_sizes = 1;
        details.flagReasons.push(
          `Inconsistent page sizes: ${metadata.pageSizes.map(ps => `Page ${ps.page}: ${ps.width}x${ps.height}`).join(', ')}`
        );
      }
    }

    // Check 4: Missing critical metadata
    const critical = ['author', 'creator', 'creationDate'];
    const missing = critical.filter(f => !metadata[f]);
    if (missing.length >= 2) {
      features.missing_metadata = 1;
      details.flagReasons.push(`Missing critical metadata fields: ${missing.join(', ')}`);
    }

    // Check 5: Future dates
    const now = new Date();
    if (metadata.creationDate && new Date(metadata.creationDate) > now) {
      features.future_dates = 1;
      details.flagReasons.push(`Creation date ${metadata.creationDate} is in the future`);
    }
    if (metadata.modificationDate && new Date(metadata.modificationDate) > now) {
      features.future_dates = 1;
      details.flagReasons.push(`Modification date ${metadata.modificationDate} is in the future`);
    }
  } catch (error) {
    console.error('MetadataEngine error:', error.message);
    details.error = error.message;
  }

  return { features, details };
}
