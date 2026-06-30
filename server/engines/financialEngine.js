/**
 * TamperSense — Financial Engine
 * 
 * Deterministic mathematical verification on extracted document text.
 * Features: math_mismatch, percentage_error, round_number_suspicious, missing_line_items
 */

export function extractFinancialFeatures(extractedText) {
  const features = {
    math_mismatch: 0,
    percentage_error: 0,
    round_number_suspicious: 0,
    missing_line_items: 0
  };
  const details = { engine: 'financial', extractedAmounts: [], flagReasons: [] };

  if (!extractedText || extractedText.length < 10) return { features, details };

  try {
    // Check 1: Math mismatch (total vs sum of line items)
    const mathResult = checkMathConsistency(extractedText);
    details.extractedAmounts = mathResult.amounts;
    if (mathResult.mismatchDetected) {
      features.math_mismatch = 1;
      details.flagReasons.push(
        `Total mismatch: stated ${fmtINR(mathResult.statedTotal)} but items sum to ${fmtINR(mathResult.calculatedTotal)} (diff: ${fmtINR(Math.abs(mathResult.statedTotal - mathResult.calculatedTotal))})`
      );
    }

    // Check 2: Percentage errors
    const pctResult = checkPercentages(extractedText);
    if (pctResult.errorDetected) {
      features.percentage_error = 1;
      for (const err of pctResult.errors) details.flagReasons.push(err);
    }

    // Check 3: Suspicious round numbers
    const amounts = mathResult.amounts;
    if (amounts.length >= 3) {
      const roundCount = amounts.filter(a => a >= 1000 && a % 1000 === 0).length;
      if (roundCount / amounts.length > 0.8) {
        features.round_number_suspicious = 1;
        details.flagReasons.push(`${roundCount}/${amounts.length} amounts are suspiciously round`);
      }
    }

    // Check 4: Missing expected line items
    const textLower = extractedText.toLowerCase();
    const isPropertyDoc = textLower.includes('property') && textLower.includes('sale deed');
    if (isPropertyDoc && /(?:Rs\.?|INR|₹)\s*[\d,]+/i.test(extractedText)) {
      const expectedItems = [
        { term: 'stamp duty', aliases: ['stamp duty', 'stamp charges'] },
        { term: 'registration', aliases: ['registration charge', 'registration fee'] }
      ];
      const missingItems = expectedItems
        .filter(item => !item.aliases.some(a => textLower.includes(a)))
        .map(item => item.term);
      if (missingItems.length > 0) {
        // Only flag if we are very confident this is a property document and it's missing these crucial things
        features.missing_line_items = 1;
        details.flagReasons.push(`Missing expected items: ${missingItems.join(', ')}`);
      }
    }
  } catch (error) {
    console.error('FinancialEngine error:', error.message);
    details.error = error.message;
  }

  return { features, details };
}

function checkMathConsistency(text) {
  const result = { amounts: [], statedTotal: 0, calculatedTotal: 0, mismatchDetected: false };
  
  // Only attempt strict math validation if we explicitly see total-related keywords
  const lowerText = text.toLowerCase();
  if (!lowerText.includes('total') && !lowerText.includes('sum')) return result;

  const amountRegex = /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi;
  let match;
  const amounts = [];
  while ((match = amountRegex.exec(text)) !== null) {
    const value = parseFloat(match[1].replace(/,/g, '')) || 0;
    if (value > 0) amounts.push(value);
  }
  result.amounts = amounts;
  if (amounts.length < 3) return result;

  const sorted = [...amounts].sort((a, b) => b - a);
  const candidateTotal = sorted[0];
  const lineItems = sorted.slice(1);
  const calculatedSum = lineItems.reduce((s, v) => s + v, 0);
  result.statedTotal = candidateTotal;
  result.calculatedTotal = calculatedSum;

  const tolerance = candidateTotal * 0.01;
  // Make sure the calculated sum is at least somewhat close to candidate to avoid catching completely unrelated numbers
  if (Math.abs(candidateTotal - calculatedSum) > tolerance && calculatedSum > 0 && calculatedSum > candidateTotal * 0.5) {
    result.mismatchDetected = true;
  }
  return result;
}

function checkPercentages(text) {
  const result = { errorDetected: false, errors: [] };
  
  // Only attempt strict percentage validation if we find exact percentage syntax near currency
  const pctRegex = /\((\d+(?:\.\d+)?)%\)\s*(?:Rs\.?|INR|₹)\s*([\d,]+)/gi;
  let match;
  let hasPercentages = false;
  
  const amountRegex = /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi;
  let amtMatch;
  const allAmounts = [];
  while ((amtMatch = amountRegex.exec(text)) !== null) {
    allAmounts.push(parseFloat(amtMatch[1].replace(/,/g, '')) || 0);
  }

  while ((match = pctRegex.exec(text)) !== null) {
    hasPercentages = true;
    const pctValue = parseFloat(match[1]);
    const statedAmount = parseFloat(match[2].replace(/,/g, '')) || 0;
    if (allAmounts.length >= 3) {
      const sorted = [...allAmounts].sort((a, b) => b - a);
      const baseAmount = sorted[1] > sorted[0] * 0.3 ? sorted[1] : sorted[0];
      const expectedAmount = baseAmount * (pctValue / 100);
      const tolerance = expectedAmount * 0.05;
      
      // Prevent wild false positives if the base amount is guessed wrong
      if (Math.abs(statedAmount - expectedAmount) > tolerance && expectedAmount > 0 && statedAmount < baseAmount) {
        result.errorDetected = true;
        result.errors.push(`${pctValue}% should be ${fmtINR(expectedAmount)} but stated as ${fmtINR(statedAmount)}`);
      }
    }
  }
  return result;
}

function fmtINR(num) { return `Rs. ${num.toLocaleString('en-IN')}`; }
