// Quick script to create a test PDF with known suspicious characteristics
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';

async function createTestPDF() {
  const pdfDoc = await PDFDocument.create();
  
  // Set suspicious metadata - creation date AFTER modification date
  pdfDoc.setTitle('Property Sale Deed - Plot No. 42');
  pdfDoc.setAuthor('Rajesh Kumar Sharma');
  pdfDoc.setCreator('Adobe Acrobat Pro DC');
  pdfDoc.setProducer('PDFtk - A Handy Tool for Manipulating PDF Documents');
  pdfDoc.setCreationDate(new Date('2025-06-01'));
  pdfDoc.setModificationDate(new Date('2024-01-15')); // Before creation = suspicious!

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Page 1 - Property deed with suspicious content
  const page1 = pdfDoc.addPage([595, 842]); // A4
  let y = 780;
  const margin = 60;

  page1.drawText('PROPERTY SALE DEED', { x: margin + 140, y, font: boldFont, size: 20, color: rgb(0, 0, 0) });
  y -= 40;
  page1.drawText('Registration No: PROP/2023/UP/007890', { x: margin, y, font, size: 12 });
  y -= 25;
  page1.drawText('Date: 15/08/2023', { x: margin, y, font, size: 12 });
  y -= 40;

  page1.drawText('THIS DEED OF SALE is executed on this 15th day of August 2023', { x: margin, y, font, size: 11 });
  y -= 20;
  page1.drawText('by the following parties:', { x: margin, y, font, size: 11 });
  y -= 30;

  page1.drawText('SELLER: Mr. Vikram Singh (PAN: UVWXY7890Z)', { x: margin, y, font: boldFont, size: 11 });
  y -= 20;
  page1.drawText('Aadhaar: 9876 5432 9999', { x: margin + 20, y, font, size: 10 });
  y -= 25;
  page1.drawText('BUYER: Ms. Priya Nair (PAN: FGHIJ5678K)', { x: margin, y, font: boldFont, size: 11 });
  y -= 20;
  page1.drawText('Aadhaar: 1234 5678 5678', { x: margin + 20, y, font, size: 10 });
  y -= 35;

  page1.drawText('PROPERTY DETAILS:', { x: margin, y, font: boldFont, size: 12 });
  y -= 20;
  page1.drawText('This is a freehold residential property located in Sector 42,', { x: margin, y, font, size: 11 });
  y -= 18;
  page1.drawText('Lucknow, Uttar Pradesh. The property is classified as commercial', { x: margin, y, font, size: 11 });
  y -= 18;
  page1.drawText('grade land suitable for both residential and commercial use.', { x: margin, y, font, size: 11 });
  y -= 30;

  // Financial details with intentional math error
  page1.drawText('FINANCIAL DETAILS:', { x: margin, y, font: boldFont, size: 12 });
  y -= 25;
  page1.drawText('Description                          Amount (INR)', { x: margin, y, font: boldFont, size: 10 });
  y -= 3;
  page1.drawLine({ start: { x: margin, y }, end: { x: 500, y }, thickness: 1 });
  y -= 18;
  page1.drawText('Base Property Value                  Rs. 50,00,000', { x: margin, y, font, size: 10 });
  y -= 18;
  page1.drawText('Stamp Duty (6%)                      Rs. 3,00,000', { x: margin, y, font, size: 10 });
  y -= 18;
  page1.drawText('Registration Charges (1%)            Rs. 50,000', { x: margin, y, font, size: 10 });
  y -= 18;
  page1.drawText('Legal Fees                           Rs. 25,000', { x: margin, y, font, size: 10 });
  y -= 18;
  page1.drawText('Miscellaneous                        Rs. 10,000', { x: margin, y, font, size: 10 });
  y -= 3;
  page1.drawLine({ start: { x: margin, y }, end: { x: 500, y }, thickness: 1 });
  y -= 18;
  // Intentional total mismatch: actual sum = 53,85,000 but stated as 55,00,000
  page1.drawText('Grand Total                          Rs. 55,00,000', { x: margin, y, font: boldFont, size: 10 });
  y -= 40;

  page1.drawText('Auditor: CA Vikram Gill (FCA-099999)', { x: margin, y, font, size: 10 });
  y -= 20;
  page1.drawText('Company: U11111KA2015PLC000000', { x: margin, y, font, size: 10 });
  y -= 40;

  // Contradictory terms
  page1.drawText('This secured loan agreement for the unsecured property transfer', { x: margin, y, font, size: 10 });
  y -= 18;
  page1.drawText('is governed under the fixed rate terms with floating rate adjustments.', { x: margin, y, font, size: 10 });
  y -= 30;

  page1.drawText('DRAFT - NOT FOR OFFICIAL USE', { x: margin + 100, y, font: boldFont, size: 14, color: rgb(0.8, 0, 0) });

  // Page 2 - different size (suspicious!)
  const page2 = pdfDoc.addPage([612, 792]); // US Letter instead of A4
  page2.drawText('ANNEXURE A - Schedule of Payment', { x: 60, y: 720, font: boldFont, size: 16 });
  page2.drawText('Payment schedule details...', { x: 60, y: 680, font, size: 11 });
  page2.drawText('Future payment date: 25/12/2028', { x: 60, y: 650, font, size: 11 });

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync('test-forged-document.pdf', pdfBytes);
  console.log('✅ Test forged document created: test-forged-document.pdf');
  console.log('   Suspicious characteristics embedded:');
  console.log('   - Creation date AFTER modification date');
  console.log('   - Producer: PDFtk (manipulation tool)');
  console.log('   - Known fraudulent property registration: PROP/2023/UP/007890');
  console.log('   - Flagged PAN number: UVWXY7890Z');
  console.log('   - Flagged Aadhaar ending in 9999');
  console.log('   - Suspended auditor: FCA-099999');
  console.log('   - Struck-off company: U11111KA2015PLC000000');
  console.log('   - Mathematical total mismatch (55L stated vs 53.85L actual)');
  console.log('   - Contradictory terms: freehold/commercial, secured/unsecured, fixed/floating');
  console.log('   - "DRAFT" watermark');
  console.log('   - Inconsistent page sizes (A4 + US Letter)');
  console.log('   - Future date reference (2028)');
}

createTestPDF().catch(console.error);
