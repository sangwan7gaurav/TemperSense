/**
 * TamperSense — Visual Engine (Feature Wrapper)
 * 
 * Wraps existing ELA visual forensics to output structured binary features.
 * Features: ela_high_deviation, ela_suspicious_blocks
 */

import { analyzeVisualForensics } from '../analyzers/visualForensics.js';

const ELA_AVG_THRESHOLD = 20;
const ELA_BLOCK_THRESHOLD = 5;

export async function extractVisualFeatures(fileBuffer, filename, isPDF) {
  const features = { ela_high_deviation: 0, ela_suspicious_blocks: 0 };
  const details = { engine: 'visual', avgDiff: 0, maxDiff: 0, blockCount: 0, flagReasons: [] };

  let visualResult = { findings: [], metadata: {}, pageImages: [], elaImages: [] };

  try {
    // Reuse existing visual forensics analyzer for raw data
    visualResult = await analyzeVisualForensics(fileBuffer, filename, isPDF);

    // Extract ELA stats from findings
    const elaFindings = visualResult.findings.filter(f => f.type === 'ela_anomaly' || f.type === 'ela_summary');
    const elaSummary = visualResult.findings.find(f => f.type === 'ela_summary');

    if (elaSummary) {
      // Parse avgDiff from description
      const avgMatch = elaSummary.description.match(/deviation of ([\d.]+)/);
      if (avgMatch) {
        details.avgDiff = parseFloat(avgMatch[1]);
        if (details.avgDiff > ELA_AVG_THRESHOLD) {
          features.ela_high_deviation = 1;
          details.flagReasons.push(`ELA average deviation ${details.avgDiff} exceeds threshold ${ELA_AVG_THRESHOLD}`);
        }
      }
    }

    const elaAnomalies = visualResult.findings.filter(f => f.type === 'ela_anomaly');
    details.blockCount = elaAnomalies.length;
    if (details.blockCount > ELA_BLOCK_THRESHOLD) {
      features.ela_suspicious_blocks = 1;
      details.flagReasons.push(`${details.blockCount} suspicious ELA blocks (threshold: ${ELA_BLOCK_THRESHOLD})`);
    }
  } catch (error) {
    console.error('VisualEngine error:', error.message);
    details.error = error.message;
  }

  return {
    features,
    details,
    metadata: visualResult.metadata || {},
    pageImages: visualResult.pageImages || [],
    elaImages: visualResult.elaImages || []
  };
}
