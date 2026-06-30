/**
 * TamperSense — PDF Renderer
 * 
 * Reads dataset_manifest.json and renders each record as a PDF.
 * Separates data generation from rendering for clean architecture.
 * 
 * Usage: node training/renderPDFs.js
 */

import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MANIFEST_FILE = path.join(__dirname, 'dataset_manifest.json');
const OUTPUT_DIR = path.join(__dirname, '..', 'dataset');

function fmtINR(num) {
  if (num === 0) return '0';
  return num.toLocaleString('en-IN');
}

async function renderPDF(record) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const m = 60; // margin

  // Set metadata
  doc.setTitle(record.title || 'Property Sale Deed');
  doc.setAuthor(record.seller);
  doc.setCreator(record.producer || 'Adobe Acrobat Pro DC');
  doc.setProducer(record.producer || 'Adobe Acrobat Pro DC');
  
  if (record.creationDate) doc.setCreationDate(new Date(record.creationDate));
  if (record.modificationDate) doc.setModificationDate(new Date(record.modificationDate));

  // Main page
  const pageSize = record.pageSize || [595, 842];
  const page = doc.addPage(pageSize);
  let y = 780;

  // Title
  const titleText = record.title || 'PROPERTY SALE DEED';
  page.drawText(titleText.includes('DEED') ? titleText : 'PROPERTY SALE DEED', {
    x: m + 100, y, font: bold, size: 20
  });
  y -= 10;

  // Divider
  page.drawLine({ start: { x: m, y }, end: { x: pageSize[0] - m, y }, thickness: 1, color: rgb(0.3, 0.3, 0.3) });
  y -= 25;

  // Registration & Date
  page.drawText(`Registration No: ${record.registrationNo}`, { x: m, y, font, size: 11 });
  y -= 18;
  page.drawText(`Date of Sale: ${record.saleDate}`, { x: m, y, font, size: 11 });
  y -= 18;
  page.drawText(`Date of Registration: ${record.registrationDate}`, { x: m, y, font, size: 11 });
  y -= 25;

  // Parties
  page.drawText('PARTIES TO THE DEED:', { x: m, y, font: bold, size: 12 });
  y -= 20;
  page.drawText(`SELLER: ${record.seller} (PAN: ${record.sellerPan})`, { x: m, y, font: bold, size: 11 });
  y -= 18;
  page.drawText(`BUYER: ${record.buyer} (PAN: ${record.buyerPan})`, { x: m, y, font: bold, size: 11 });
  y -= 25;

  // Property Details
  page.drawText('PROPERTY DETAILS:', { x: m, y, font: bold, size: 12 });
  y -= 20;
  page.drawText(`Property Type: ${record.propertyType}`, { x: m, y, font, size: 11 });
  y -= 18;
  page.drawText(`Location: ${record.location.full}`, { x: m, y, font, size: 11 });
  y -= 18;

  // Truncate address if too long for PDF line
  const addr = record.propertyAddress || '';
  if (addr.length > 80) {
    page.drawText(`Address: ${addr.substring(0, 78)}`, { x: m, y, font, size: 10 });
    y -= 14;
    page.drawText(`         ${addr.substring(78)}`, { x: m, y, font, size: 10 });
  } else {
    page.drawText(`Address: ${addr}`, { x: m, y, font, size: 10 });
  }
  y -= 25;

  // Financial Details
  page.drawText('FINANCIAL DETAILS:', { x: m, y, font: bold, size: 12 });
  y -= 20;
  page.drawText(`Base Property Value                  Rs. ${fmtINR(record.baseValue)}`, { x: m, y, font, size: 10 });
  y -= 16;

  if (record.stampDuty > 0) {
    page.drawText(`Stamp Duty (${record.stampDutyPercent || 6}%)                      Rs. ${fmtINR(record.stampDuty)}`, { x: m, y, font, size: 10 });
    y -= 16;
  }
  if (record.regCharges > 0) {
    page.drawText(`Registration Charges (${record.regChargesPercent || 1}%)            Rs. ${fmtINR(record.regCharges)}`, { x: m, y, font, size: 10 });
    y -= 16;
  }
  if (record.legalFees > 0) {
    page.drawText(`Legal Fees                           Rs. ${fmtINR(record.legalFees)}`, { x: m, y, font, size: 10 });
    y -= 16;
  }
  page.drawText(`Grand Total                          Rs. ${fmtINR(record.grandTotal)}`, { x: m, y, font: bold, size: 10 });
  y -= 25;

  // Auditor
  page.drawText(`Auditor: ${record.auditorId}`, { x: m, y, font, size: 10 });
  y -= 20;

  // Legal Reference
  if (record.legalRef) {
    page.drawText(`Under: ${record.legalRef}`, { x: m, y, font, size: 9, color: rgb(0.3, 0.3, 0.3) });
    y -= 18;
  }

  // Clauses
  if (record.clauses && record.clauses.length > 0) {
    y -= 5;
    page.drawText('TERMS AND CONDITIONS:', { x: m, y, font: bold, size: 10 });
    y -= 16;
    for (const clause of record.clauses) {
      if (y < 80) break; // Don't overflow
      const truncated = clause.length > 85 ? clause.substring(0, 83) + '...' : clause;
      page.drawText(`• ${truncated}`, { x: m + 10, y, font, size: 9 });
      y -= 14;
    }
  }

  // Draft watermark
  if (record.draftWatermark) {
    page.drawText('DRAFT - NOT FOR OFFICIAL USE', {
      x: m + 80, y: 400, font: bold, size: 24,
      color: rgb(0.85, 0.1, 0.1), opacity: 0.3, rotate: { type: 'degrees', angle: 0 }
    });
  }

  // Annexure page
  if (record.annexure) {
    const annexPageSize = record.annexurePageSize || pageSize;
    const p2 = doc.addPage(annexPageSize);
    let ay = 720;
    p2.drawText('ANNEXURE A', { x: 60, y: ay, font: bold, size: 16 });
    ay -= 30;

    if (record.annexure.content) {
      const lines = record.annexure.content.split('\n');
      for (const line of lines) {
        if (ay < 60) break;
        p2.drawText(line, { x: 60, y: ay, font, size: 11 });
        ay -= 18;
      }
    }
    if (record.annexure.propertyType) {
      p2.drawText(`Property Type: ${record.annexure.propertyType}`, { x: 60, y: ay, font, size: 11 });
      ay -= 18;
    }
    if (record.annexure.sellerName) {
      p2.drawText(`Seller: ${record.annexure.sellerName}`, { x: 60, y: ay, font, size: 11 });
      ay -= 18;
    }
    if (record.annexure.buyerName) {
      p2.drawText(`Buyer: ${record.annexure.buyerName}`, { x: 60, y: ay, font, size: 11 });
      ay -= 18;
    }
    if (record.annexure.address) {
      p2.drawText(`Property Address: ${record.annexure.address}`, { x: 60, y: ay, font, size: 11 });
      ay -= 18;
    }
    if (record.annexure.note) {
      p2.drawText(record.annexure.note, { x: 60, y: ay, font, size: 9, color: rgb(0.5, 0.5, 0.5) });
    }
  }

  return doc.save();
}

async function main() {
  console.log('📄 TamperSense — PDF Renderer');
  console.log(`   Reading manifest: ${MANIFEST_FILE}\n`);

  if (!fs.existsSync(MANIFEST_FILE)) {
    console.error('❌ Manifest not found. Run generateDataset.js first.');
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf-8'));
  console.log(`   Total records: ${manifest.total_records}`);
  console.log(`   Distribution:`, manifest.distribution);

  const genuineDir = path.join(OUTPUT_DIR, 'genuine');
  const fraudDir = path.join(OUTPUT_DIR, 'fraud');
  fs.mkdirSync(genuineDir, { recursive: true });
  fs.mkdirSync(fraudDir, { recursive: true });

  // Clear existing
  for (const f of fs.readdirSync(genuineDir)) fs.unlinkSync(path.join(genuineDir, f));
  for (const f of fs.readdirSync(fraudDir)) fs.unlinkSync(path.join(fraudDir, f));

  let genuineCount = 0, fraudCount = 0, errors = 0;

  for (let i = 0; i < manifest.records.length; i++) {
    const record = manifest.records[i];
    try {
      const bytes = await renderPDF(record);
      const isGenuine = record.risk_level === 'genuine';
      const dir = isGenuine ? genuineDir : fraudDir;
      const prefix = isGenuine ? 'genuine' : `fraud_${record.risk_level}`;
      const idx = isGenuine ? genuineCount : fraudCount;
      const filename = `${prefix}_${String(idx).padStart(4, '0')}.pdf`;

      fs.writeFileSync(path.join(dir, filename), bytes);

      if (isGenuine) genuineCount++;
      else fraudCount++;
    } catch (e) {
      errors++;
      if (errors < 5) console.error(`   ❌ Error rendering record ${record.id}: ${e.message}`);
    }

    if ((i + 1) % 200 === 0) {
      console.log(`   ${i + 1}/${manifest.records.length} rendered (${errors} errors)`);
    }
  }

  console.log(`\n✅ Done! Rendered ${genuineCount} genuine + ${fraudCount} fraud PDFs`);
  console.log(`   Output: ${OUTPUT_DIR}`);
  console.log(`   Errors: ${errors}`);
  console.log('\n   Next step: node training/buildDataset.js');
}

main().catch(console.error);
