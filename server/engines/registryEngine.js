/**
 * TamperSense — Registry Engine
 * 
 * Cross-references entities from document text against mock databases.
 * Features: invalid_auditor, invalid_registration, flagged_identity, entity_not_found
 */

import { lookupEntity } from '../data/mockDatabase.js';

const ENTITY_PATTERNS = [
  { regex: /PROP\/\d{4}\/[A-Z]{2}\/\d{4,6}/gi, type: 'property_registration', label: 'Property Registration' },
  { regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g, type: 'pan', label: 'PAN Number' },
  { regex: /\b(FCA|ACA)-\d{5,6}\b/gi, type: 'auditor_id', label: 'Auditor Membership' },
  { regex: /\b[UL]\d{5}[A-Z]{2}\d{4}(?:PLC|PTC)\d{6}\b/gi, type: 'company_cin', label: 'Company CIN' }
];
const AADHAAR_REGEX = /\b\d{4}\s?\d{4}\s?\d{4}\b/g;
const BAD_STATUSES = ['INVALID', 'SUSPENDED', 'REVOKED', 'FRAUDULENT', 'STRUCK_OFF', 'FLAGGED'];

export function extractRegistryFeatures(extractedText) {
  const features = { invalid_auditor: 0, invalid_registration: 0, flagged_identity: 0, entity_not_found: 0 };
  const details = { engine: 'registry', entitiesFound: [], lookupResults: [], flagReasons: [] };

  if (!extractedText || extractedText.length < 5) return { features, details };

  try {
    const entities = extractAllEntities(extractedText);
    details.entitiesFound = entities.map(e => ({ type: e.type, value: e.value }));

    for (const entity of entities) {
      const dbResult = lookupEntity(entity.type, entity.value);
      details.lookupResults.push({
        type: entity.type, label: entity.label, value: entity.value,
        status: dbResult.status, name: dbResult.name || dbResult.owner || null,
        note: dbResult.note || null
      });

      const isBad = BAD_STATUSES.includes(dbResult.status);
      const isNotFound = dbResult.status === 'NOT_FOUND';

      if (entity.type === 'auditor_id') {
        if (isBad) { features.invalid_auditor = 1; details.flagReasons.push(`Auditor ${entity.value}: ${dbResult.status}${dbResult.note ? ' — ' + dbResult.note : ''}`); }
        if (isNotFound) { features.entity_not_found = 1; details.flagReasons.push(`Auditor ${entity.value} not found in ICAI database`); }
      }
      if (entity.type === 'property_registration' || entity.type === 'company_cin') {
        if (isBad) { features.invalid_registration = 1; details.flagReasons.push(`Registration ${entity.value}: ${dbResult.status}${dbResult.note ? ' — ' + dbResult.note : ''}`); }
        if (isNotFound) { features.entity_not_found = 1; details.flagReasons.push(`Registration ${entity.value} not found in registry`); }
      }
      if (entity.type === 'pan' || entity.type === 'aadhaar') {
        if (isBad) { features.flagged_identity = 1; details.flagReasons.push(`${entity.type.toUpperCase()} ${entity.value}: ${dbResult.status}${dbResult.note ? ' — ' + dbResult.note : ''}`); }
        if (isNotFound) { features.entity_not_found = 1; details.flagReasons.push(`${entity.type.toUpperCase()} ${entity.value} not found in database`); }
      }
    }
  } catch (error) {
    console.error('RegistryEngine error:', error.message);
    details.error = error.message;
  }

  return { features, details };
}

function extractAllEntities(text) {
  const entities = [];
  for (const { regex, type, label } of ENTITY_PATTERNS) {
    const matches = text.match(regex) || [];
    for (const m of matches) entities.push({ type, label, value: m.toUpperCase() });
  }
  const aadhaarMatches = text.match(AADHAAR_REGEX) || [];
  for (const m of aadhaarMatches) {
    const last4 = m.replace(/\s/g, '').slice(-4);
    entities.push({ type: 'aadhaar', label: 'Aadhaar Number', value: last4 });
  }
  const seen = new Set();
  return entities.filter(e => {
    const k = `${e.type}:${e.value}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
