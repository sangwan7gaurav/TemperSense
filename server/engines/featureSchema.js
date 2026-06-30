/**
 * TamperSense — Feature Schema
 * 
 * Central definition of all features extracted by the forensic engines.
 * This is the single source of truth for the ML feature vector.
 * 
 * Each feature is binary (0/1) or normalized (0.0–1.0) for ML compatibility.
 * 
 * Labels support multiclass classification:
 *   - risk_level: genuine, low, medium, high, critical
 *   - fraud_categories: financial, identity, registry, temporal, logical, metadata, semantic, formatting
 *   - affected_fields: specific fields that were tampered
 */

export const FEATURE_SCHEMA = {
  // ═══════════════════════════════════════════
  // Metadata Engine Features
  // ═══════════════════════════════════════════
  creation_after_modification: {
    engine: 'metadata',
    type: 'binary',
    description: 'Creation date is after modification date'
  },
  producer_suspicious: {
    engine: 'metadata',
    type: 'binary',
    description: 'PDF producer is a known manipulation tool (PDFtk, iTextSharp, etc.)'
  },
  multiple_page_sizes: {
    engine: 'metadata',
    type: 'binary',
    description: 'Document has inconsistent page dimensions'
  },
  missing_metadata: {
    engine: 'metadata',
    type: 'binary',
    description: 'Critical metadata fields (author, creator, dates) are missing'
  },
  future_dates: {
    engine: 'metadata',
    type: 'binary',
    description: 'Document contains dates in the future'
  },

  // ═══════════════════════════════════════════
  // Financial Engine Features
  // ═══════════════════════════════════════════
  math_mismatch: {
    engine: 'financial',
    type: 'binary',
    description: 'Stated totals do not match sum of line items'
  },
  percentage_error: {
    engine: 'financial',
    type: 'binary',
    description: 'Stated percentages do not match calculated values'
  },
  round_number_suspicious: {
    engine: 'financial',
    type: 'binary',
    description: 'Suspiciously round numbers in financial data'
  },
  missing_line_items: {
    engine: 'financial',
    type: 'binary',
    description: 'Expected financial line items are missing'
  },

  // ═══════════════════════════════════════════
  // Registry Engine Features
  // ═══════════════════════════════════════════
  invalid_auditor: {
    engine: 'registry',
    type: 'binary',
    description: 'Auditor membership ID is invalid, suspended, or not found'
  },
  invalid_registration: {
    engine: 'registry',
    type: 'binary',
    description: 'Property or company registration is invalid, revoked, or fraudulent'
  },
  flagged_identity: {
    engine: 'registry',
    type: 'binary',
    description: 'PAN, Aadhaar, or other identity number is flagged or invalid'
  },
  entity_not_found: {
    engine: 'registry',
    type: 'binary',
    description: 'Referenced entities could not be found in any database'
  },

  // ═══════════════════════════════════════════
  // Contradiction Engine Features
  // ═══════════════════════════════════════════
  contradiction_detected: {
    engine: 'contradiction',
    type: 'binary',
    description: 'Contradictory terms found (e.g., secured + unsecured)'
  },
  draft_watermark: {
    engine: 'contradiction',
    type: 'binary',
    description: 'Document contains DRAFT or SAMPLE watermark text'
  },
  property_type_conflict: {
    engine: 'contradiction',
    type: 'binary',
    description: 'Conflicting property type references (residential vs commercial)'
  },

  // ═══════════════════════════════════════════
  // Visual Engine Features (optional)
  // ═══════════════════════════════════════════
  ela_high_deviation: {
    engine: 'visual',
    type: 'binary',
    description: 'ELA average deviation above threshold (possible pixel editing)'
  },
  ela_suspicious_blocks: {
    engine: 'visual',
    type: 'binary',
    description: 'Multiple localized blocks with high ELA deviation'
  }
};

// ═══════════════════════════════════════════
// Rich Label Definitions
// ═══════════════════════════════════════════

export const RISK_LEVELS = ['genuine', 'low', 'medium', 'high', 'critical'];
export const RISK_LEVEL_MAP = { genuine: 0, low: 1, medium: 2, high: 3, critical: 4 };

export const FRAUD_CATEGORIES = [
  'financial', 'identity', 'registry', 'temporal',
  'logical', 'metadata', 'semantic', 'formatting'
];

/** Get ordered list of feature names (column order for CSV) */
export function getFeatureNames() {
  return Object.keys(FEATURE_SCHEMA);
}

/** Get features belonging to a specific engine */
export function getEngineFeatures(engineName) {
  return Object.entries(FEATURE_SCHEMA)
    .filter(([, def]) => def.engine === engineName)
    .map(([name]) => name);
}

/** Create an empty feature vector (all zeros) */
export function createEmptyFeatureVector() {
  const vector = {};
  for (const name of Object.keys(FEATURE_SCHEMA)) {
    vector[name] = 0;
  }
  return vector;
}

/** Validate a feature vector against the schema */
export function validateFeatureVector(vector) {
  const errors = [];
  for (const name of Object.keys(FEATURE_SCHEMA)) {
    if (!(name in vector)) {
      errors.push(`Missing feature: ${name}`);
    } else if (typeof vector[name] !== 'number') {
      errors.push(`Feature "${name}" must be a number, got ${typeof vector[name]}`);
    } else if (vector[name] < 0 || vector[name] > 1) {
      errors.push(`Feature "${name}" must be between 0 and 1, got ${vector[name]}`);
    }
  }
  return { valid: errors.length === 0, errors };
}

/** Convert feature vector to ordered array (for ML input) */
export function featureVectorToArray(vector) {
  return getFeatureNames().map(name => vector[name] || 0);
}

/**
 * Convert feature vector to CSV row with rich labels.
 * 
 * @param {Object} vector - Feature vector
 * @param {Object} labels - Rich labels { risk_level, fraud_categories, affected_fields }
 * @returns {string} CSV row
 */
export function featureVectorToCSVRow(vector, labels = null) {
  const values = featureVectorToArray(vector);
  if (labels !== null) {
    // Binary label (backward compatible)
    values.push(labels.risk_level === 'genuine' ? 0 : 1);
    // Risk level as integer (0=genuine, 1=low, 2=medium, 3=high, 4=critical)
    values.push(RISK_LEVEL_MAP[labels.risk_level] ?? 0);
    // Fraud category flags (one-hot encoded for each category)
    for (const cat of FRAUD_CATEGORIES) {
      values.push(labels.fraud_categories.includes(cat) ? 1 : 0);
    }
    // Anomaly count
    values.push(labels.anomaly_count || 0);
    // Is adversarial genuine
    values.push(labels.is_adversarial_genuine ? 1 : 0);
  }
  return values.join(',');
}

/**
 * Get CSV header with rich label columns.
 * @param {boolean} includeLabels - Whether to include label columns
 */
export function getCSVHeader(includeLabels = true) {
  const names = [...getFeatureNames()];
  if (includeLabels) {
    names.push('label');           // binary: 0/1
    names.push('risk_level');      // ordinal: 0-4
    // One-hot fraud category columns
    for (const cat of FRAUD_CATEGORIES) {
      names.push(`cat_${cat}`);
    }
    names.push('anomaly_count');
    names.push('is_adversarial');
  }
  return names.join(',');
}
