/**
 * TamperSense — Risk Engine
 * 
 * Aggregates findings from all three analysis layers,
 * computes a unified risk score, and generates a human-readable summary.
 */

const SEVERITY_WEIGHTS = {
  CRITICAL: 40,
  HIGH: 25,
  MEDIUM: 10,
  LOW: 3
};

const LAYER_NAMES = {
  visual: 'Visual Forensics (Pixel Check)',
  semantic: 'Semantic Logic (Context Check)',
  crossref: 'Cross-Reference (Database Check)'
};

/**
 * Compute the overall risk assessment from all layer results
 */
export function computeRiskAssessment(visualResults, semanticResults, crossRefResults) {
  // Collect all findings
  const allFindings = [
    ...visualResults.findings.map(f => ({ ...f, layer: f.layer || 'visual' })),
    ...semanticResults.findings.map(f => ({ ...f, layer: f.layer || 'semantic' })),
    ...crossRefResults.findings.map(f => ({ ...f, layer: f.layer || 'crossref' }))
  ].filter(f => f.type !== 'error' && f.type !== 'extraction_info' && f.type !== 'extraction_warning');

  // Calculate raw weighted score
  let rawScore = 0;
  const severityCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  const layerScores = { visual: 0, semantic: 0, crossref: 0 };

  for (const finding of allFindings) {
    const weight = SEVERITY_WEIGHTS[finding.severity] || 0;
    rawScore += weight;
    severityCounts[finding.severity] = (severityCounts[finding.severity] || 0) + 1;
    layerScores[finding.layer] = (layerScores[finding.layer] || 0) + weight;
  }

  // Normalize to 0-100 scale (cap at 100)
  const score = Math.min(100, rawScore);

  // Determine risk category
  let category;
  if (score >= 76) category = 'CRITICAL';
  else if (score >= 51) category = 'HIGH';
  else if (score >= 26) category = 'MEDIUM';
  else category = 'LOW';

  // Generate human-readable summary
  const summary = generateSummary(allFindings, score, category, severityCounts, layerScores);

  // Sort findings by severity
  const severityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  allFindings.sort((a, b) => (severityOrder[a.severity] || 4) - (severityOrder[b.severity] || 4));

  return {
    score,
    category,
    summary,
    allFindings,
    severityCounts,
    layerScores,
    layerBreakdown: {
      visual: {
        name: LAYER_NAMES.visual,
        score: Math.min(100, layerScores.visual),
        findingsCount: allFindings.filter(f => f.layer === 'visual').length
      },
      semantic: {
        name: LAYER_NAMES.semantic,
        score: Math.min(100, layerScores.semantic),
        findingsCount: allFindings.filter(f => f.layer === 'semantic').length
      },
      crossref: {
        name: LAYER_NAMES.crossref,
        score: Math.min(100, layerScores.crossref),
        findingsCount: allFindings.filter(f => f.layer === 'crossref').length
      }
    }
  };
}

/**
 * Generate a human-readable risk summary
 */
function generateSummary(findings, score, category, counts, layerScores) {
  if (findings.length === 0) {
    return 'No significant issues detected. The document appears to be consistent across all analysis layers. However, this automated analysis should be supplemented with manual review for critical underwriting decisions.';
  }

  const parts = [];

  // Opening statement
  switch (category) {
    case 'CRITICAL':
      parts.push(`⚠️ CRITICAL RISK: This document has been flagged with a risk score of ${score}/100 due to multiple severe anomalies detected across the analysis layers.`);
      break;
    case 'HIGH':
      parts.push(`🔴 HIGH RISK: This document has a risk score of ${score}/100. Significant issues were identified that warrant immediate manual review before proceeding with underwriting.`);
      break;
    case 'MEDIUM':
      parts.push(`🟡 MEDIUM RISK: This document has a risk score of ${score}/100. Some anomalies were detected that may indicate issues with document authenticity.`);
      break;
    case 'LOW':
      parts.push(`🟢 LOW RISK: This document has a risk score of ${score}/100. Minor observations were noted but no significant tampering indicators were found.`);
      break;
  }

  // Layer-specific summaries
  if (layerScores.visual > 0) {
    const visualFindings = findings.filter(f => f.layer === 'visual');
    const critVisual = visualFindings.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH');
    if (critVisual.length > 0) {
      parts.push(`\n\n📷 Visual Forensics: ${critVisual.length} high-severity finding(s) detected. ${critVisual[0].description}`);
    } else {
      parts.push(`\n\n📷 Visual Forensics: ${visualFindings.length} observation(s) noted in document pixel/metadata analysis.`);
    }
  }

  if (layerScores.semantic > 0) {
    const semFindings = findings.filter(f => f.layer === 'semantic');
    const critSem = semFindings.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH');
    if (critSem.length > 0) {
      parts.push(`\n\n📝 Semantic Logic: ${critSem.length} high-severity finding(s). ${critSem[0].description}`);
    } else {
      parts.push(`\n\n📝 Semantic Logic: ${semFindings.length} observation(s) from content analysis.`);
    }
  }

  if (layerScores.crossref > 0) {
    const xrefFindings = findings.filter(f => f.layer === 'crossref');
    const critXref = xrefFindings.filter(f => f.severity === 'CRITICAL' || f.severity === 'HIGH');
    if (critXref.length > 0) {
      parts.push(`\n\n🔍 Cross-Reference: ${critXref.length} high-severity finding(s). ${critXref[0].description}`);
    } else {
      parts.push(`\n\n🔍 Cross-Reference: ${xrefFindings.length} entity verification result(s).`);
    }
  }

  // Severity breakdown
  const severityParts = [];
  if (counts.CRITICAL > 0) severityParts.push(`${counts.CRITICAL} critical`);
  if (counts.HIGH > 0) severityParts.push(`${counts.HIGH} high`);
  if (counts.MEDIUM > 0) severityParts.push(`${counts.MEDIUM} medium`);
  if (counts.LOW > 0) severityParts.push(`${counts.LOW} low`);

  parts.push(`\n\n📊 Total: ${findings.length} finding(s) — ${severityParts.join(', ')}.`);

  return parts.join('');
}
