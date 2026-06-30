/**
 * TamperSense — Layer 3: Cross-Reference Analyzer
 * 
 * Extracts entities (registration numbers, PAN, Aadhaar, auditor IDs, CIN)
 * and verifies them against the mock government/bank database.
 */

import { lookupEntity } from '../data/mockDatabase.js';

/**
 * Main cross-reference analysis entry point
 */
export async function analyzeCrossReference(fileBuffer, filename, isPDF) {
  const findings = [];
  const entities = [];

  try {
    // Extract text from the file for entity detection
    let text = '';

    if (isPDF) {
      try {
        const pdfParse = (await import('pdf-parse')).default;
        const pdfData = await pdfParse(fileBuffer);
        text = pdfData.text || '';
      } catch (e) {
        console.log('    ⚠️ PDF text extraction failed, trying raw buffer scan:', e.message);
      }
      // Fallback: scan raw PDF bytes for entity patterns
      if (!text || text.length < 20) {
        const rawStr = fileBuffer.toString('latin1').replace(/[^\x20-\x7E\n]/g, ' ');
        text = rawStr;
      }
    } else {
      // For images, we'd use OCR - but text may have been extracted in Layer 2
      // For now, convert buffer to string if possible
      text = fileBuffer.toString('utf-8').replace(/[^\x20-\x7E\n]/g, ' ');
    }

    // Extract entities using regex patterns
    const extracted = extractEntities(text);
    entities.push(...extracted);

    // Cross-reference each entity against mock database
    for (const entity of entities) {
      const result = lookupEntity(entity.type, entity.value);

      let severity = 'LOW';
      let title = '';
      let description = '';

      switch (result.status) {
        case 'VALID':
          severity = 'LOW';
          title = `${entity.label} Verified`;
          description = `${entity.label} "${entity.value}" found in database. Registered to: ${result.name || result.owner || 'N/A'}.`;
          entity.verified = true;
          break;

        case 'INVALID':
          severity = 'CRITICAL';
          title = `Invalid ${entity.label}`;
          description = `${entity.label} "${entity.value}" does not exist in any database. ${result.note || 'This may be fabricated.'}`;
          entity.verified = false;
          break;

        case 'FRAUDULENT':
          severity = 'CRITICAL';
          title = `KNOWN FRAUDULENT ${entity.label}`;
          description = `⚠️ ${entity.label} "${entity.value}" is flagged as FRAUDULENT in the database. ${result.note || ''}`;
          entity.verified = false;
          entity.fraudulent = true;
          break;

        case 'FLAGGED':
          severity = 'HIGH';
          title = `${entity.label} Flagged for Review`;
          description = `${entity.label} "${entity.value}" exists but is flagged: ${result.note || 'Requires manual review.'}`;
          entity.verified = false;
          break;

        case 'SUSPENDED':
        case 'REVOKED':
        case 'STRUCK_OFF':
          severity = 'HIGH';
          title = `${entity.label} ${result.status}`;
          description = `${entity.label} "${entity.value}" status: ${result.status}. ${result.note || ''}`;
          entity.verified = false;
          break;

        case 'NOT_FOUND':
          severity = 'MEDIUM';
          title = `${entity.label} Not Found`;
          description = `${entity.label} "${entity.value}" could not be verified against available databases. Manual verification recommended.`;
          entity.verified = null;
          break;

        default:
          severity = 'LOW';
          title = `${entity.label} Check Inconclusive`;
          description = `Unable to verify ${entity.label} "${entity.value}".`;
          entity.verified = null;
      }

      findings.push({
        id: `xref-${entity.type}-${entities.indexOf(entity)}`,
        layer: 'crossref',
        type: 'entity_verification',
        severity,
        title,
        description,
        entity: entity,
        dbResult: result,
        coordinates: null
      });
    }

    // If no entities found at all
    if (entities.length === 0) {
      findings.push({
        id: 'xref-none',
        layer: 'crossref',
        type: 'extraction_info',
        severity: 'LOW',
        title: 'No Verifiable Entities Found',
        description: 'Could not extract any registration numbers, PAN, Aadhaar, or other identifiers to cross-reference.',
        coordinates: null
      });
    }

  } catch (error) {
    console.error('Cross-reference error:', error.message);
    findings.push({
      id: 'xref-err',
      layer: 'crossref',
      type: 'error',
      severity: 'LOW',
      title: 'Cross-Reference Check Incomplete',
      description: `Error during entity verification: ${error.message}`,
      coordinates: null
    });
  }

  return { findings, entities };
}

/**
 * Extract structured entities from text using regex patterns
 */
function extractEntities(text) {
  const entities = [];
  if (!text || text.length < 5) return entities;

  // Property Registration Number: PROP/YYYY/XX/NNNNNN
  const propPattern = /PROP\/\d{4}\/[A-Z]{2}\/\d{4,6}/gi;
  const propMatches = text.match(propPattern) || [];
  for (const match of propMatches) {
    entities.push({
      type: 'property_registration',
      label: 'Property Registration',
      value: match.toUpperCase(),
      source: 'regex'
    });
  }

  // PAN Number: XXXXX0000X (5 letters, 4 digits, 1 letter)
  const panPattern = /\b[A-Z]{5}\d{4}[A-Z]\b/g;
  const panMatches = text.match(panPattern) || [];
  for (const match of panMatches) {
    entities.push({
      type: 'pan',
      label: 'PAN Number',
      value: match,
      source: 'regex'
    });
  }

  // Aadhaar: 4-digit groups (xxxx xxxx xxxx) — extract last 4
  const aadhaarPattern = /\b\d{4}\s?\d{4}\s?\d{4}\b/g;
  const aadhaarMatches = text.match(aadhaarPattern) || [];
  for (const match of aadhaarMatches) {
    const digits = match.replace(/\s/g, '');
    const last4 = digits.slice(-4);
    entities.push({
      type: 'aadhaar',
      label: 'Aadhaar Number',
      value: last4,
      source: 'regex',
      masked: `XXXX XXXX ${last4}`
    });
  }

  // Auditor ID: FCA-NNNNNN or ACA-NNNNNN
  const auditorPattern = /\b(FCA|ACA)-\d{5,6}\b/gi;
  const auditorMatches = text.match(auditorPattern) || [];
  for (const match of auditorMatches) {
    entities.push({
      type: 'auditor_id',
      label: 'Auditor Membership',
      value: match.toUpperCase(),
      source: 'regex'
    });
  }

  // Company CIN: U/L + 5 digits + 2 letter state + 4 digit year + PLC/PTC + 6 digits
  const cinPattern = /\b[UL]\d{5}[A-Z]{2}\d{4}(?:PLC|PTC)\d{6}\b/gi;
  const cinMatches = text.match(cinPattern) || [];
  for (const match of cinMatches) {
    entities.push({
      type: 'company_cin',
      label: 'Company CIN',
      value: match.toUpperCase(),
      source: 'regex'
    });
  }

  // Deduplicate
  const seen = new Set();
  return entities.filter(e => {
    const key = `${e.type}:${e.value}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
