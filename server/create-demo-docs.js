import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sourceGenuineDir = path.join(__dirname, 'dataset', 'genuine');
const sourceFraudDir = path.join(__dirname, 'dataset', 'fraud');
const demoDir = path.join(__dirname, '..', 'demo-docs');

if (!fs.existsSync(demoDir)) fs.mkdirSync(demoDir);

try {
  // Grab 1 genuine
  const genuineFiles = fs.readdirSync(sourceGenuineDir);
  fs.copyFileSync(path.join(sourceGenuineDir, genuineFiles[0]), path.join(demoDir, '1-genuine-document.pdf'));

  // Grab specific frauds
  const fraudFiles = fs.readdirSync(sourceFraudDir);
  const type1 = fraudFiles.find(f => f.includes('type1'));
  const type2 = fraudFiles.find(f => f.includes('type2'));
  const type3 = fraudFiles.find(f => f.includes('type3'));
  const type4 = fraudFiles.find(f => f.includes('type4'));
  const type5 = fraudFiles.find(f => f.includes('type5'));

  if (type1) fs.copyFileSync(path.join(sourceFraudDir, type1), path.join(demoDir, '2-low-risk-math-fraud.pdf'));
  if (type2) fs.copyFileSync(path.join(sourceFraudDir, type2), path.join(demoDir, '3-medium-risk-metadata-fraud.pdf'));
  if (type3) fs.copyFileSync(path.join(sourceFraudDir, type3), path.join(demoDir, '4-high-risk-registry-fraud.pdf'));
  if (type4) fs.copyFileSync(path.join(sourceFraudDir, type4), path.join(demoDir, '5-critical-risk-contradiction.pdf'));
  if (type5) fs.copyFileSync(path.join(sourceFraudDir, type5), path.join(demoDir, '6-mixed-anomalies.pdf'));

  console.log('✅ Demo documents copied successfully to /demo-docs folder!');
  console.log('Use these files to test the live dashboard.');
} catch(err) {
  console.error('Failed to copy demo documents:', err.message);
}
