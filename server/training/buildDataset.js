/**
 * TamperSense — Dataset Builder (Rich Labels)
 * 
 * Runs every PDF in dataset/ through feature extraction engines
 * and outputs a labeled CSV file for ML training.
 * 
 * Uses dataset_manifest.json for rich labels:
 *   - risk_level: genuine(0), low(1), medium(2), high(3), critical(4)
 *   - fraud_categories: one-hot encoded (financial, identity, registry, etc.)
 *   - anomaly_count: number of injected anomalies
 *   - is_adversarial: whether it's an adversarial genuine document
 * 
 * Usage: node training/buildDataset.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { extractAllFeatures } from '../engines/featureExtractor.js';
import { getCSVHeader, featureVectorToCSVRow } from '../engines/featureSchema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATASET_DIR = path.join(__dirname, '..', 'dataset');
const MANIFEST_FILE = path.join(__dirname, 'dataset_manifest.json');
const OUTPUT_FILE = path.join(__dirname, 'features_dataset.csv');

async function main() {
  console.log('📊 TamperSense — Feature Dataset Builder (Rich Labels)');
  console.log(`   Input:  ${DATASET_DIR}`);
  console.log(`   Output: ${OUTPUT_FILE}\n`);

  const genuineDir = path.join(DATASET_DIR, 'genuine');
  const fraudDir = path.join(DATASET_DIR, 'fraud');

  if (!fs.existsSync(genuineDir) || !fs.existsSync(fraudDir)) {
    console.error('❌ Dataset directories not found. Run generateDataset.js + renderPDFs.js first.');
    process.exit(1);
  }

  // Load manifest for rich labels
  let manifest = null;
  let recordsByFilename = {};
  if (fs.existsSync(MANIFEST_FILE)) {
    console.log('   📋 Manifest found — using rich labels');
    manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf-8'));
    
    // Build lookup maps by index (genuine idx and fraud idx)
    let genuineIdx = 0, fraudIdx = 0;
    for (const record of manifest.records) {
      const isGenuine = record.risk_level === 'genuine';
      const prefix = isGenuine ? 'genuine' : `fraud_${record.risk_level}`;
      const idx = isGenuine ? genuineIdx++ : fraudIdx++;
      const filename = `${prefix}_${String(idx).padStart(4, '0')}.pdf`;
      recordsByFilename[filename] = record;
    }
    console.log(`   Mapped ${Object.keys(recordsByFilename).length} records from manifest`);
  } else {
    console.log('   ⚠️ No manifest found — using binary labels (legacy mode)');
  }

  const genuineFiles = fs.readdirSync(genuineDir).filter(f => f.endsWith('.pdf')).sort();
  const fraudFiles = fs.readdirSync(fraudDir).filter(f => f.endsWith('.pdf')).sort();
  console.log(`   Found ${genuineFiles.length} genuine + ${fraudFiles.length} fraud PDFs`);

  // Write CSV header with rich label columns
  fs.writeFileSync(OUTPUT_FILE, getCSVHeader(true) + '\n');

  let processed = 0, errors = 0;
  const total = genuineFiles.length + fraudFiles.length;

  // Process genuine documents
  console.log('\n📄 Processing genuine documents...');
  for (const file of genuineFiles) {
    try {
      const buffer = fs.readFileSync(path.join(genuineDir, file));
      const result = await extractAllFeatures(buffer, file, true);
      
      // Get rich labels from manifest or use defaults
      const record = recordsByFilename[file];
      const labels = record ? {
        risk_level: record.risk_level,
        fraud_categories: record.fraud_categories || [],
        anomaly_count: record.anomaly_count || 0,
        is_adversarial_genuine: record.is_adversarial_genuine || false
      } : {
        risk_level: 'genuine',
        fraud_categories: [],
        anomaly_count: 0,
        is_adversarial_genuine: false
      };

      fs.appendFileSync(OUTPUT_FILE, featureVectorToCSVRow(result.featureVector, labels) + '\n');
    } catch (e) {
      errors++;
      if (errors < 10) console.error(`   ⚠️ Error processing ${file}: ${e.message}`);
    }
    processed++;
    if (processed % 100 === 0) console.log(`   ${processed}/${total} processed (${errors} errors)`);
  }

  // Process fraud documents
  console.log('\n🚨 Processing fraud documents...');
  for (const file of fraudFiles) {
    try {
      const buffer = fs.readFileSync(path.join(fraudDir, file));
      const result = await extractAllFeatures(buffer, file, true);
      
      // Get rich labels from manifest or use defaults
      const record = recordsByFilename[file];
      const labels = record ? {
        risk_level: record.risk_level,
        fraud_categories: record.fraud_categories || [],
        anomaly_count: record.anomaly_count || 0,
        is_adversarial_genuine: record.is_adversarial_genuine || false
      } : {
        risk_level: 'high',  // Legacy fallback
        fraud_categories: ['financial'],
        anomaly_count: 1,
        is_adversarial_genuine: false
      };

      fs.appendFileSync(OUTPUT_FILE, featureVectorToCSVRow(result.featureVector, labels) + '\n');
    } catch (e) {
      errors++;
      if (errors < 10) console.error(`   ⚠️ Error processing ${file}: ${e.message}`);
    }
    processed++;
    if (processed % 100 === 0) console.log(`   ${processed}/${total} processed (${errors} errors)`);
  }

  console.log(`\n✅ Dataset built: ${OUTPUT_FILE}`);
  console.log(`   Total rows: ${processed - errors} | Errors: ${errors}`);

  // Preview
  const lines = fs.readFileSync(OUTPUT_FILE, 'utf-8').trim().split('\n');
  console.log(`\n📋 Preview (header + first 3 rows):`);
  for (const line of lines.slice(0, 4)) console.log(`   ${line.substring(0, 120)}...`);

  // Statistics
  if (manifest) {
    console.log('\n📊 Label Distribution:');
    console.log(`   Genuine: ${manifest.distribution.genuine + manifest.distribution.adversarial_genuine}`);
    console.log(`     └─ Standard: ${manifest.distribution.genuine}`);
    console.log(`     └─ Adversarial: ${manifest.distribution.adversarial_genuine}`);
    console.log(`   Low Risk: ${manifest.distribution.low}`);
    console.log(`   Medium Risk: ${manifest.distribution.medium}`);
    console.log(`   High Risk: ${manifest.distribution.high}`);
    console.log(`   Critical: ${manifest.distribution.critical}`);
  }

  console.log('\n   Next step: python training/train_model.py');
}

main().catch(console.error);
