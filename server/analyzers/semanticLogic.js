/**
 * TamperSense — Layer 2: Semantic Logic Analyzer
 * 
 * Extracts text via OCR and uses LLM reasoning (or mock) to verify
 * mathematical totals, date consistency, and logical coherence.
 */

import Tesseract from 'tesseract.js';
import sharp from 'sharp';

/**
 * Main semantic logic analysis entry point
 */
export async function analyzeSemanticLogic(fileBuffer, filename, isPDF) {
  const findings = [];
  let extractedText = '';
  let tables = [];

  try {
    // Convert to image for OCR
    let imageBuffer;
    if (isPDF) {
      // For PDFs, create a text-extraction representation
      // In production, each page would be rendered separately
      imageBuffer = await sharp(fileBuffer)
        .resize(1200, null, { withoutEnlargement: true })
        .png()
        .toBuffer()
        .catch(() => null);
    } else {
      imageBuffer = await sharp(fileBuffer)
        .resize(1200, null, { withoutEnlargement: true })
        .png()
        .toBuffer();
    }

    // OCR extraction
    if (imageBuffer) {
      console.log('    📝 Running OCR extraction...');
      const ocrResult = await runOCR(imageBuffer);
      extractedText = ocrResult.text;
      tables = ocrResult.tables;
    }

    // If we got text from OCR or the file itself, analyze it
    if (extractedText && extractedText.length > 10) {
      // Mathematical verification
      const mathFindings = verifyMathematics(extractedText);
      findings.push(...mathFindings);

      // Date consistency check
      const dateFindings = verifyDateConsistency(extractedText);
      findings.push(...dateFindings);

      // Logical analysis (mock LLM)
      const logicFindings = await analyzeLLM(extractedText, tables);
      findings.push(...logicFindings);
    } else {
      // Try to extract text directly from PDF using pdf-parse
      try {
        const pdfParse = (await import('pdf-parse')).default;
        const pdfData = await pdfParse(fileBuffer);
        extractedText = pdfData.text || '';

        if (extractedText.length > 10) {
          findings.push(...verifyMathematics(extractedText));
          findings.push(...verifyDateConsistency(extractedText));
          findings.push(...(await analyzeLLM(extractedText, tables)));
        }
      } catch (e) {
        console.log('    ⚠️ PDF text extraction fallback failed:', e.message);
      }
    }

    if (!extractedText || extractedText.length < 10) {
      findings.push({
        id: 'sem-no-text',
        layer: 'semantic',
        type: 'extraction_warning',
        severity: 'LOW',
        title: 'Limited Text Extracted',
        description: 'Could not extract sufficient text for semantic analysis. Document may be image-only or heavily encrypted.',
        coordinates: null
      });
    }

  } catch (error) {
    console.error('Semantic analysis error:', error.message);
    findings.push({
      id: 'sem-err',
      layer: 'semantic',
      type: 'error',
      severity: 'LOW',
      title: 'Semantic Analysis Incomplete',
      description: `Error during semantic analysis: ${error.message}`,
      coordinates: null
    });
  }

  return { findings, extractedText: extractedText.substring(0, 2000), tables };
}

/**
 * Run Tesseract OCR on an image
 */
async function runOCR(imageBuffer) {
  try {
    const worker = await Tesseract.createWorker('eng');
    const { data } = await worker.recognize(imageBuffer);
    await worker.terminate();

    // Extract table-like structures from word bounding boxes
    const tables = extractTables(data);

    return {
      text: data.text || '',
      confidence: data.confidence || 0,
      tables
    };
  } catch (error) {
    console.error('OCR error:', error.message);
    return { text: '', confidence: 0, tables: [] };
  }
}

/**
 * Extract table-like structures from OCR word positions
 */
function extractTables(ocrData) {
  const tables = [];
  if (!ocrData.lines || ocrData.lines.length === 0) return tables;

  // Group lines by vertical proximity to detect rows
  const rows = [];
  let currentRow = [];
  let lastY = -1;

  for (const line of ocrData.lines) {
    const y = line.bbox ? line.bbox.y0 : 0;
    if (lastY >= 0 && Math.abs(y - lastY) > 5) {
      if (currentRow.length > 0) rows.push(currentRow);
      currentRow = [];
    }
    currentRow.push(line.text || '');
    lastY = y;
  }
  if (currentRow.length > 0) rows.push(currentRow);

  // Look for rows that have number patterns (potential table data)
  const numericRows = rows.filter(row =>
    row.some(cell => /\d+[.,]\d+|\d{3,}/.test(cell))
  );

  if (numericRows.length >= 2) {
    tables.push({
      rows: numericRows,
      rowCount: numericRows.length,
      type: 'detected_numeric_table'
    });
  }

  return tables;
}

/**
 * Verify mathematical consistency in extracted text
 */
function verifyMathematics(text) {
  const findings = [];

  // Find patterns like "Total: 1,23,456" or "Sum = 500,000"
  const numberPattern = /(?:total|sum|amount|balance|grand\s*total|net|gross)[\s:=]+(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)/gi;
  const matches = [...text.matchAll(numberPattern)];

  // Find individual line items with amounts
  const lineItemPattern = /^.*?(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)\s*$/gm;
  const lineItems = [...text.matchAll(lineItemPattern)];

  // Extract all numbers from the text
  const allNumbers = [];
  const numExtract = /(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)/g;
  let m;
  while ((m = numExtract.exec(text)) !== null) {
    const num = parseFloat(m[1].replace(/,/g, ''));
    if (!isNaN(num) && num > 0) {
      allNumbers.push(num);
    }
  }

  // Check if any "total" matches could be the sum of other numbers
  for (const match of matches) {
    const totalValue = parseFloat(match[1].replace(/,/g, ''));
    if (isNaN(totalValue) || totalValue <= 0) continue;

    // Try to find a subset of numbers that adds up to this total
    const otherNumbers = allNumbers.filter(n => n !== totalValue && n < totalValue);
    const actualSum = otherNumbers.reduce((a, b) => a + b, 0);

    if (otherNumbers.length >= 2 && Math.abs(actualSum - totalValue) > 1 && actualSum > 0) {
      const diff = totalValue - actualSum;
      const percentOff = Math.abs(diff / totalValue) * 100;

      if (percentOff > 1 && percentOff < 50) {
        findings.push({
          id: `math-sum-${findings.length}`,
          layer: 'semantic',
          type: 'math_inconsistency',
          severity: percentOff > 10 ? 'HIGH' : 'MEDIUM',
          title: 'Mathematical Total Mismatch',
          description: `Stated total of ${totalValue.toLocaleString()} doesn't match computed sum of ${actualSum.toLocaleString()} (difference: ${Math.abs(diff).toLocaleString()}, ${percentOff.toFixed(1)}% off).`,
          coordinates: null
        });
      }
    }
  }

  // Check for suspicious round numbers
  const roundNumbers = allNumbers.filter(n => n >= 10000 && n % 1000 === 0);
  if (roundNumbers.length >= 3 && roundNumbers.length / allNumbers.length > 0.7) {
    findings.push({
      id: 'math-round',
      layer: 'semantic',
      type: 'math_suspicious',
      severity: 'MEDIUM',
      title: 'Suspicious Round Numbers',
      description: `${roundNumbers.length} of ${allNumbers.length} monetary values are perfectly round numbers. Real financial documents typically have varied amounts.`,
      coordinates: null
    });
  }

  return findings;
}

/**
 * Verify date consistency in extracted text
 */
function verifyDateConsistency(text) {
  const findings = [];

  // Extract dates in various formats
  const datePatterns = [
    /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/g,
    /(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/g,
    /(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})/gi,
    /(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/gi
  ];

  const dates = [];
  for (const pattern of datePatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      try {
        const dateStr = match[0];
        const parsed = new Date(dateStr);
        if (!isNaN(parsed.getTime())) {
          dates.push({ str: dateStr, date: parsed });
        }
      } catch (e) { /* skip invalid */ }
    }
  }

  // Check for future dates
  const now = new Date();
  const futureDates = dates.filter(d => d.date > now);
  if (futureDates.length > 0) {
    findings.push({
      id: 'date-future',
      layer: 'semantic',
      type: 'date_anomaly',
      severity: 'HIGH',
      title: 'Future Date Detected',
      description: `Document contains ${futureDates.length} date(s) in the future: ${futureDates.map(d => d.str).join(', ')}. This is suspicious for a historical document.`,
      coordinates: null
    });
  }

  // Check for dates that are very old
  const veryOld = dates.filter(d => d.date.getFullYear() < 1950);
  if (veryOld.length > 0) {
    findings.push({
      id: 'date-old',
      layer: 'semantic',
      type: 'date_anomaly',
      severity: 'LOW',
      title: 'Very Old Date Found',
      description: `Document references dates before 1950: ${veryOld.map(d => d.str).join(', ')}. Verify if these are legitimate historical references.`,
      coordinates: null
    });
  }

  // Check chronological order
  if (dates.length >= 2) {
    const sorted = [...dates].sort((a, b) => a.date - b.date);
    for (let i = 1; i < sorted.length; i++) {
      const gap = (sorted[i].date - sorted[i - 1].date) / (864e5);
      if (gap > 365 * 10) {
        findings.push({
          id: `date-gap-${i}`,
          layer: 'semantic',
          type: 'date_anomaly',
          severity: 'MEDIUM',
          title: 'Large Date Gap in Document',
          description: `${Math.round(gap)} day gap between "${sorted[i - 1].str}" and "${sorted[i].str}". Unusual for a single document.`,
          coordinates: null
        });
        break;
      }
    }
  }

  return findings;
}

/**
 * Mock LLM analysis (simulates Gemini API response)
 * In production, this would call the actual Gemini API
 */
async function analyzeLLM(text, tables) {
  const findings = [];

  // Simulate LLM analysis delay
  await new Promise(resolve => setTimeout(resolve, 500));

  // Perform rule-based "LLM-like" analysis

  // 1. Check for contradictory statements
  const contradictions = findContradictions(text);
  findings.push(...contradictions);

  // 2. Check for suspicious patterns
  const patterns = findSuspiciousPatterns(text);
  findings.push(...patterns);

  // 3. Check for missing standard clauses
  const missingClauses = checkStandardClauses(text);
  findings.push(...missingClauses);

  return findings;
}

function findContradictions(text) {
  const findings = [];
  const lower = text.toLowerCase();

  // Check for conflicting terms
  const conflictPairs = [
    ['secured loan', 'unsecured'],
    ['freehold', 'leasehold'],
    ['residential', 'commercial'],
    ['individual', 'company'],
    ['fixed rate', 'floating rate']
  ];

  for (const [term1, term2] of conflictPairs) {
    if (lower.includes(term1) && lower.includes(term2)) {
      findings.push({
        id: `llm-conflict-${term1.replace(/\s/g, '')}`,
        layer: 'semantic',
        type: 'logical_contradiction',
        severity: 'HIGH',
        title: 'Contradictory Terms Found',
        description: `Document contains both "${term1}" and "${term2}" which are mutually exclusive classifications. This may indicate document assembly from incompatible templates.`,
        coordinates: null
      });
    }
  }

  return findings;
}

function findSuspiciousPatterns(text) {
  const findings = [];
  const lower = text.toLowerCase();

  // Check for common forgery indicators
  if (/\b(draft|sample|specimen|not\s+valid|test)\b/i.test(text)) {
    findings.push({
      id: 'llm-draft',
      layer: 'semantic',
      type: 'suspicious_content',
      severity: 'CRITICAL',
      title: 'Draft/Sample Watermark Detected',
      description: 'Document contains text indicating it is a draft, sample, or specimen. It should not be used for underwriting.',
      coordinates: null
    });
  }

  // Check for repeated paragraphs (copy-paste indicator)
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 50);
  const seen = new Set();
  for (const sentence of sentences) {
    const normalized = sentence.trim().toLowerCase();
    if (seen.has(normalized)) {
      findings.push({
        id: 'llm-duplicate',
        layer: 'semantic',
        type: 'suspicious_content',
        severity: 'MEDIUM',
        title: 'Duplicate Content Detected',
        description: 'Identical paragraphs found in the document, suggesting copy-paste construction.',
        coordinates: null
      });
      break;
    }
    seen.add(normalized);
  }

  return findings;
}

function checkStandardClauses(text) {
  const findings = [];
  const lower = text.toLowerCase();

  // For property documents
  if (lower.includes('property') || lower.includes('deed') || lower.includes('registration')) {
    const requiredTerms = ['witness', 'stamp', 'registration', 'boundary'];
    const missing = requiredTerms.filter(t => !lower.includes(t));
    if (missing.length >= 2) {
      findings.push({
        id: 'llm-missing-clauses',
        layer: 'semantic',
        type: 'completeness_issue',
        severity: 'MEDIUM',
        title: 'Missing Standard Legal Terms',
        description: `Property document is missing expected terms: ${missing.join(', ')}. Legitimate property documents typically include these.`,
        coordinates: null
      });
    }
  }

  return findings;
}
