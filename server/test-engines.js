/**
 * Quick test: analyze the test-forged-document.pdf using the engines directly
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { extractAllFeatures } from './engines/featureExtractor.js';
import { classifyFraud } from './engines/fraudClassifier.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pdfPath = path.join(__dirname, 'test-forged-document.pdf');
const buffer = fs.readFileSync(pdfPath);

console.log('🔬 Testing feature extraction on test-forged-document.pdf...\n');

import { getExplanation } from './engines/aiExplanation.js';

const extraction = await extractAllFeatures(buffer, 'test-forged-document.pdf', true);
const classification = await classifyFraud(extraction.featureVector);
const aiExplanation = await getExplanation(classification.riskScore, classification.activeFeatures);

console.log('\n═══════════════════════════════════════');
console.log('📊 FEATURE VECTOR:');
console.log(JSON.stringify(extraction.featureVector, null, 2));

console.log('\n📋 CLASSIFICATION:');
console.log(`   Risk Score: ${classification.riskScore}/100`);
console.log(`   Category:   ${classification.riskCategory}`);
console.log(`   Method:     ${classification.method}`);
console.log(`   Active:     ${classification.activeFeatures.map(f => f.feature).join(', ')}`);

console.log('\n📝 ALL FINDINGS:');
for (const f of extraction.allFindings) {
  console.log(`   [${f.engine}] ${f.finding}`);
}

console.log('\n🧠 AI EXPLANATION:');
console.log(`   ${aiExplanation}`);
console.log('═══════════════════════════════════════');
