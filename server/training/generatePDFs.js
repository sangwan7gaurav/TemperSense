/**
 * TamperSense — Synthetic PDF Generator
 * 
 * Generates 500 genuine + 500 fraud PDFs for ML training.
 * Fraud types: 1=Math, 2=Metadata, 3=Registry, 4=Contradiction, 5=Combo
 * 
 * Usage: node training/generatePDFs.js
 */

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GENUINE_COUNT = 500;
const FRAUD_COUNT = 500;
const OUTPUT_DIR = path.join(__dirname, '..', 'dataset');

const VALID_AUDITORS = ['FCA-012345', 'ACA-067890'];
const VALID_REGS = ['PROP/2024/MH/001234', 'PROP/2023/DL/005678', 'PROP/2022/KA/009012'];
const VALID_PANS = ['ABCDE1234F', 'FGHIJ5678K', 'KLMNO9012P', 'PQRST3456U'];
const BAD_AUDITORS = ['FCA-099999', 'ACA-000001', 'FCA-111111'];
const BAD_REGS = ['PROP/2024/TN/003456', 'PROP/2023/UP/007890'];
const BAD_PANS = ['UVWXY7890Z', 'ZZZZZ0000Z'];
const BAD_COMPANIES = ['U11111KA2015PLC000000'];

const NAMES = [
  'Rajesh Kumar Sharma', 'Priya Nair', 'Venkatesh Rao', 'Anita Desai',
  'Suresh Mehta', 'Kavitha Reddy', 'Amit Patel', 'Deepa Krishnan',
  'Vikram Singh', 'Sunita Joshi', 'Mahesh Gupta', 'Lakshmi Iyer'
];
const LOCATIONS = [
  'Mumbai, Maharashtra', 'New Delhi', 'Bangalore, Karnataka',
  'Chennai, Tamil Nadu', 'Hyderabad, Telangana', 'Pune, Maharashtra'
];
const LEGIT_PRODUCERS = ['Adobe Acrobat Pro DC', 'Microsoft Word', 'Adobe InDesign'];
const SUSPICIOUS_PRODUCERS = [
  'PDFtk - A Handy Tool for Manipulating PDF Documents',
  'iTextSharp 5.5.13', 'Nitro Pro 13', 'Sejda SDK'
];

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const roundAmt = (min, max) => Math.round(randInt(min, max) / 1000) * 1000;

async function generateGenuinePDF(i) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const seller = pick(NAMES);
  const buyer = pick(NAMES.filter(n => n !== seller));

  let cDate = new Date(`2024-0${randInt(1, 9)}-${randInt(10, 28)}`);
  let mDate = new Date(cDate.getTime() + randInt(1, 30) * 86400000);
  let producer = pick(LEGIT_PRODUCERS);
  
  // 10% chance of a minor metadata anomaly in genuine docs (edge case)
  if (Math.random() < 0.1) {
    if (Math.random() < 0.5) {
      cDate = new Date(Date.now() + 86400000); // 1 day in the future
    } else {
      producer = pick(SUSPICIOUS_PRODUCERS); // Suspicious producer
    }
  }

  doc.setTitle(`Property Sale Deed - ${pick(LOCATIONS)}`);
  doc.setAuthor(seller);
  doc.setCreator(pick(LEGIT_PRODUCERS));
  doc.setProducer(producer);
  doc.setCreationDate(cDate);
  doc.setModificationDate(mDate);

  const page = doc.addPage([595, 842]);
  let y = 780;
  const m = 60;

  page.drawText('PROPERTY SALE DEED', { x: m + 140, y, font: bold, size: 20 });
  y -= 35;
  page.drawText(`Registration No: ${pick(VALID_REGS)}`, { x: m, y, font, size: 11 });
  y -= 20;
  page.drawText(`Date: ${cDate.toLocaleDateString('en-IN')}`, { x: m, y, font, size: 11 });
  y -= 30;
  page.drawText(`SELLER: ${seller} (PAN: ${pick(VALID_PANS)})`, { x: m, y, font: bold, size: 11 });
  y -= 20;
  page.drawText(`BUYER: ${buyer}`, { x: m, y, font: bold, size: 11 });
  y -= 30;
  page.drawText('Property Type: Residential', { x: m, y, font, size: 11 });
  y -= 35;

  let base = roundAmt(2000000, 10000000);
  let stamp = Math.round(base * 0.06);
  let reg = Math.round(base * 0.01);
  let legal = roundAmt(20000, 50000);

  // 10% chance of minor financial anomaly in genuine docs
  if (Math.random() < 0.1) {
    legal = 0; // Missing legal line item
  }

  let total = base + stamp + reg + legal;

  page.drawText('FINANCIAL DETAILS:', { x: m, y, font: bold, size: 12 });
  y -= 22;
  page.drawText(`Base Property Value                  Rs. ${base.toLocaleString('en-IN')}`, { x: m, y, font, size: 10 });
  y -= 16;
  page.drawText(`Stamp Duty (6%)                      Rs. ${stamp.toLocaleString('en-IN')}`, { x: m, y, font, size: 10 });
  y -= 16;
  page.drawText(`Registration Charges (1%)            Rs. ${reg.toLocaleString('en-IN')}`, { x: m, y, font, size: 10 });
  y -= 16;
  page.drawText(`Legal Fees                           Rs. ${legal.toLocaleString('en-IN')}`, { x: m, y, font, size: 10 });
  y -= 16;
  page.drawText(`Grand Total                          Rs. ${total.toLocaleString('en-IN')}`, { x: m, y, font: bold, size: 10 });
  y -= 30;
  page.drawText(`Auditor: ${pick(VALID_AUDITORS)}`, { x: m, y, font, size: 10 });

  return doc.save();
}

async function generateFraudPDF(i, fraudType) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const m = 60;

  const seller = pick(NAMES);
  const buyer = pick(NAMES.filter(n => n !== seller));
  let regNo = pick(VALID_REGS), auditor = pick(VALID_AUDITORS), pan = pick(VALID_PANS);
  let producer = pick(LEGIT_PRODUCERS);
  let cDate = new Date(`2024-0${randInt(1, 9)}-${randInt(10, 28)}`);
  let mDate = new Date(cDate.getTime() + randInt(1, 30) * 86400000);
  let pageSize = [595, 842];
  let base = roundAmt(2000000, 10000000);
  let stamp = Math.round(base * 0.06);
  let reg = Math.round(base * 0.01);
  let legal = roundAmt(20000, 50000);
  let total = base + stamp + reg + legal;
  let propType = 'Residential';
  let extraLine = '';
  let showDraft = false;

  // Define risk level combinations (Fraud scenarios)
  // fraudType 1: Single anomaly (Low Risk Fraud - Hard edge case)
  // fraudType 2: Two anomalies (Medium Risk)
  // fraudType 3: Three anomalies (High Risk)
  // fraudType 4: All categories (Critical)
  // fraudType 5: Random combinations (Noise)

  let isMathFraud = false, isMetaFraud = false, isRegFraud = false, isContraFraud = false;

  const types = ['math', 'meta', 'reg', 'contra'];
  // Shuffle array
  types.sort(() => Math.random() - 0.5);

  let numAnomalies = 1;
  if (fraudType === 1) numAnomalies = 1;
  else if (fraudType === 2) numAnomalies = 2;
  else if (fraudType === 3) numAnomalies = 3;
  else if (fraudType === 4) numAnomalies = 4;
  else numAnomalies = randInt(1, 4);

  const selectedTypes = types.slice(0, numAnomalies);
  if (selectedTypes.includes('math')) isMathFraud = true;
  if (selectedTypes.includes('meta')) isMetaFraud = true;
  if (selectedTypes.includes('reg')) isRegFraud = true;
  if (selectedTypes.includes('contra')) isContraFraud = true;

  if (isMathFraud) {
    const v = randInt(1, 4);
    if (v === 1) total += roundAmt(50000, 300000); // Mismatch
    else if (v === 2) stamp = Math.round(base * 0.08); // Percentage error
    else if (v === 3) { base = roundAmt(1000000, 5000000) * 10; total = base + stamp + reg + legal; } // Extremely round number
    else if (v === 4) { reg = 0; stamp = 0; total = base + legal; } // Missing both expected items
  }

  if (isMetaFraud) {
    const v = randInt(1, 4);
    if (v === 1) mDate = new Date(cDate.getTime() - randInt(30, 365) * 86400000); // Modified before creation
    else if (v === 2) producer = pick(SUSPICIOUS_PRODUCERS); // Bad producer
    else if (v === 3) pageSize = [612, 792]; // triggers diff page size logic
    else if (v === 4) { cDate = new Date(Date.now() + randInt(10, 50) * 86400000); mDate = new Date(cDate.getTime() + 86400000); } // Future dates
  }

  if (isRegFraud) {
    const v = randInt(1, 4);
    if (v === 1) auditor = pick(BAD_AUDITORS);
    else if (v === 2) regNo = pick(BAD_REGS);
    else if (v === 3) pan = pick(BAD_PANS);
    else if (v === 4) { auditor = pick(BAD_AUDITORS); regNo = pick(BAD_REGS); pan = pick(BAD_PANS); } // Extreme registry fraud
  }

  if (isContraFraud) {
    const v = randInt(1, 3);
    if (v === 1) extraLine = 'This secured loan for the unsecured property with fixed rate and floating rate adjustments.';
    else if (v === 2) showDraft = true;
    else if (v === 3) { propType = 'Residential'; extraLine = 'The commercial property is leased.'; }
  }

  doc.setTitle(`Property Sale Deed`);
  doc.setAuthor(seller);
  doc.setCreator('Adobe Acrobat Pro DC');
  doc.setProducer(producer);
  doc.setCreationDate(cDate);
  doc.setModificationDate(mDate);

  const page = doc.addPage(pageSize);
  let y = 780;

  page.drawText('PROPERTY SALE DEED', { x: m + 140, y, font: bold, size: 20 });
  y -= 35;
  page.drawText(`Registration No: ${regNo}`, { x: m, y, font, size: 11 });
  y -= 20;
  page.drawText(`Date: ${cDate.toLocaleDateString('en-IN')}`, { x: m, y, font, size: 11 });
  y -= 30;
  page.drawText(`SELLER: ${seller} (PAN: ${pan})`, { x: m, y, font: bold, size: 11 });
  y -= 20;
  page.drawText(`BUYER: ${buyer}`, { x: m, y, font: bold, size: 11 });
  y -= 30;

  if (fraudType === 4 || fraudType === 5) {
    page.drawText(`Property Type: ${propType} and Commercial grade`, { x: m, y, font, size: 11 });
  } else {
    page.drawText(`Property Type: ${propType}`, { x: m, y, font, size: 11 });
  }
  y -= 35;

  page.drawText('FINANCIAL DETAILS:', { x: m, y, font: bold, size: 12 });
  y -= 22;
  page.drawText(`Base Property Value                  Rs. ${base.toLocaleString('en-IN')}`, { x: m, y, font, size: 10 });
  y -= 16;
  if (stamp > 0) {
    page.drawText(`Stamp Duty (6%)                      Rs. ${stamp.toLocaleString('en-IN')}`, { x: m, y, font, size: 10 });
    y -= 16;
  }
  if (reg > 0) {
    page.drawText(`Registration Charges (1%)            Rs. ${reg.toLocaleString('en-IN')}`, { x: m, y, font, size: 10 });
    y -= 16;
  }
  if (legal > 0) {
    page.drawText(`Legal Fees                           Rs. ${legal.toLocaleString('en-IN')}`, { x: m, y, font, size: 10 });
    y -= 16;
  }
  page.drawText(`Grand Total                          Rs. ${total.toLocaleString('en-IN')}`, { x: m, y, font: bold, size: 10 });
  y -= 30;
  page.drawText(`Auditor: ${auditor}`, { x: m, y, font, size: 10 });
  y -= 25;

  if (extraLine) {
    page.drawText(extraLine, { x: m, y, font, size: 10 });
    y -= 25;
  }
  if (showDraft) {
    page.drawText('DRAFT - NOT FOR OFFICIAL USE', { x: m + 100, y, font: bold, size: 14, color: rgb(0.8, 0, 0) });
  }

  // Type 2/5: second page with different size
  if ((fraudType === 2 || fraudType === 5) && pageSize[0] === 595) {
    const p2 = doc.addPage([612, 792]);
    p2.drawText('ANNEXURE A', { x: 60, y: 720, font: bold, size: 16 });
    p2.drawText('Additional details...', { x: 60, y: 680, font, size: 11 });
  }

  return doc.save();
}

async function main() {
  console.log('🏗️  TamperSense — Synthetic Training Data Generator');
  console.log(`   Generating ${GENUINE_COUNT} genuine + ${FRAUD_COUNT} fraud PDFs...\n`);

  const genuineDir = path.join(OUTPUT_DIR, 'genuine');
  const fraudDir = path.join(OUTPUT_DIR, 'fraud');
  fs.mkdirSync(genuineDir, { recursive: true });
  fs.mkdirSync(fraudDir, { recursive: true });

  console.log('📄 Generating genuine documents...');
  for (let i = 0; i < GENUINE_COUNT; i++) {
    const bytes = await generateGenuinePDF(i);
    fs.writeFileSync(path.join(genuineDir, `genuine_${String(i).padStart(4, '0')}.pdf`), bytes);
    if ((i + 1) % 100 === 0) console.log(`   ${i + 1}/${GENUINE_COUNT} genuine done`);
  }

  console.log('🚨 Generating fraud documents...');
  const perType = Math.floor(FRAUD_COUNT / 5);
  let fi = 0;
  for (let type = 1; type <= 5; type++) {
    const count = type === 5 ? FRAUD_COUNT - fi : perType;
    for (let j = 0; j < count; j++) {
      const bytes = await generateFraudPDF(fi, type);
      fs.writeFileSync(path.join(fraudDir, `fraud_type${type}_${String(fi).padStart(4, '0')}.pdf`), bytes);
      fi++;
    }
    console.log(`   Type ${type}: ${count} fraud docs generated`);
  }

  console.log(`\n✅ Done! Generated ${GENUINE_COUNT + FRAUD_COUNT} PDFs in ${OUTPUT_DIR}`);
}

main().catch(console.error);
