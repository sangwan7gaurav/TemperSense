/**
 * TamperSense — Fraud Classifier (Multiclass)
 * 
 * Three modes:
 *   1. Rule-based scoring (default, no ML needed)
 *   2. Binary XGBoost model (fraud_model.pkl)
 *   3. Multiclass risk model (risk_model.pkl) — returns risk level
 */

import { getFeatureNames } from './featureSchema.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Weight each feature by its fraud significance
const FEATURE_WEIGHTS = {
  creation_after_modification: 15,
  producer_suspicious: 10,
  multiple_page_sizes: 8,
  missing_metadata: 5,
  future_dates: 12,
  math_mismatch: 25,
  percentage_error: 18,
  round_number_suspicious: 5,
  missing_line_items: 8,
  invalid_auditor: 22,
  invalid_registration: 25,
  flagged_identity: 20,
  entity_not_found: 10,
  contradiction_detected: 15,
  draft_watermark: 12,
  property_type_conflict: 10,
  ela_high_deviation: 12,
  ela_suspicious_blocks: 8
};

// Map features to fraud categories for explainability
const FEATURE_CATEGORIES = {
  creation_after_modification: 'metadata',
  producer_suspicious: 'metadata',
  multiple_page_sizes: 'metadata',
  missing_metadata: 'metadata',
  future_dates: 'temporal',
  math_mismatch: 'financial',
  percentage_error: 'financial',
  round_number_suspicious: 'financial',
  missing_line_items: 'financial',
  invalid_auditor: 'registry',
  invalid_registration: 'registry',
  flagged_identity: 'identity',
  entity_not_found: 'registry',
  contradiction_detected: 'logical',
  draft_watermark: 'formatting',
  property_type_conflict: 'logical',
  ela_high_deviation: 'visual',
  ela_suspicious_blocks: 'visual'
};

export async function classifyFraud(featureVector) {
  const modelPath = path.join(__dirname, '..', 'models', 'fraud_model.pkl');
  const predictScriptPath = path.join(__dirname, 'predict.py');
  
  let mlResult = null;

  if (fs.existsSync(modelPath) && fs.existsSync(predictScriptPath)) {
    console.log('📊 ML models found — running inference pipeline');
    try {
      mlResult = await new Promise((resolve, reject) => {
        const pythonProcess = spawn('python', [predictScriptPath]);
        
        let output = '';
        let errorOutput = '';

        pythonProcess.stdout.on('data', (data) => {
          output += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });

        pythonProcess.on('close', (code) => {
          if (code !== 0) {
            console.error('Python script error:', errorOutput);
            resolve(null);
            return;
          }
          try {
            const result = JSON.parse(output);
            if (result.error) {
              console.error('ML Prediction error:', result.error);
              resolve(null);
            } else {
              resolve(result);
            }
          } catch (e) {
            console.error('Failed to parse ML output:', e);
            resolve(null);
          }
        });

        pythonProcess.stdin.write(JSON.stringify({
          model_path: modelPath,
          features: featureVector
        }));
        pythonProcess.stdin.end();
      });
    } catch (err) {
      console.error('Failed to run ML model:', err.message);
    }
  } else {
    console.log('⚠️ ML models not found. Using rule-based fallback.');
  }

  // Rule-based classification (always computed for explainability)
  let rawScore = 0;
  const maxPossible = Object.values(FEATURE_WEIGHTS).reduce((a, b) => a + b, 0);
  const activeFeatures = [];
  const detectedCategories = new Set();

  for (const [feature, weight] of Object.entries(FEATURE_WEIGHTS)) {
    if (featureVector[feature] === 1) {
      rawScore += weight;
      activeFeatures.push({ feature, weight, category: FEATURE_CATEGORIES[feature] || 'unknown' });
      if (FEATURE_CATEGORIES[feature]) {
        detectedCategories.add(FEATURE_CATEGORIES[feature]);
      }
    }
  }

  let riskScore, riskCategory, riskLevel, method, fraudProbability;
  let riskProbabilities = null;

  if (mlResult && mlResult.fraud_probability !== undefined) {
    fraudProbability = mlResult.fraud_probability;
    riskScore = Math.round(mlResult.fraud_probability * 100);

    // Use multiclass risk level if available
    if (mlResult.risk_level) {
      riskLevel = mlResult.risk_level;
      riskProbabilities = mlResult.risk_probabilities || null;
      riskCategory = riskLevel === 'critical' ? 'CRITICAL' : 
                     riskLevel === 'high' ? 'HIGH' : 
                     riskLevel === 'medium' ? 'MEDIUM' : 
                     riskLevel === 'low' ? 'LOW' : 'GENUINE';
      method = 'xgboost-multiclass';
    } else {
      riskCategory = riskScore >= 70 ? 'CRITICAL' : riskScore >= 50 ? 'HIGH' : riskScore >= 30 ? 'MEDIUM' : 'LOW';
      riskLevel = riskCategory.toLowerCase();
      method = 'xgboost-binary';
    }
  } else {
    // Rule-based fallback
    riskScore = Math.min(100, Math.round((rawScore / maxPossible) * 100 * 2.5));
    riskCategory = riskScore >= 70 ? 'CRITICAL' : riskScore >= 50 ? 'HIGH' : riskScore >= 30 ? 'MEDIUM' : 'LOW';
    riskLevel = riskScore < 15 ? 'genuine' : riskCategory.toLowerCase();
    fraudProbability = riskScore / 100;
    method = 'rule-based';
  }

  return {
    fraudProbability,
    riskScore,
    riskCategory,
    riskLevel,
    method,
    activeFeatures,
    detectedCategories: [...detectedCategories],
    riskProbabilities,
    rawScore,
    maxPossibleScore: maxPossible
  };
}
