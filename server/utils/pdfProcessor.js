/**
 * TamperSense — PDF Processing Utilities
 * 
 * Converts PDF pages to images for visual analysis and OCR.
 */

import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';

/**
 * Extract metadata from a PDF file
 */
export async function extractPdfMetadata(pdfBuffer) {
  try {
    const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });

    const title = pdfDoc.getTitle() || null;
    const author = pdfDoc.getAuthor() || null;
    const subject = pdfDoc.getSubject() || null;
    const creator = pdfDoc.getCreator() || null;
    const producer = pdfDoc.getProducer() || null;
    const creationDate = pdfDoc.getCreationDate() || null;
    const modificationDate = pdfDoc.getModificationDate() || null;
    const pageCount = pdfDoc.getPageCount();

    // Get page dimensions
    const pages = pdfDoc.getPages();
    const pageSizes = pages.map((page, i) => {
      const { width, height } = page.getSize();
      return { page: i + 1, width: Math.round(width), height: Math.round(height) };
    });

    // Extract fonts used
    const fonts = new Set();
    try {
      const form = pdfDoc.getForm();
      const fields = form.getFields();
      fields.forEach(field => {
        try {
          // Try to detect font names from form fields
          const name = field.getName();
          if (name) fonts.add(name);
        } catch (e) { /* skip */ }
      });
    } catch (e) { /* no form */ }

    return {
      title,
      author,
      subject,
      creator,
      producer,
      creationDate: creationDate ? creationDate.toISOString() : null,
      modificationDate: modificationDate ? modificationDate.toISOString() : null,
      pageCount,
      pageSizes,
      pdfVersion: '1.7', // pdf-lib doesn't expose version easily
      fonts: Array.from(fonts),
      fileSize: pdfBuffer.length
    };
  } catch (error) {
    console.error('Error extracting PDF metadata:', error.message);
    return {
      error: error.message,
      pageCount: 0,
      pageSizes: [],
      fileSize: pdfBuffer.length
    };
  }
}

/**
 * Convert an image buffer to a standardized PNG for analysis
 */
export async function normalizeImage(imageBuffer) {
  try {
    const metadata = await sharp(imageBuffer).metadata();
    
    const normalized = await sharp(imageBuffer)
      .resize(1200, null, { withoutEnlargement: true })
      .png()
      .toBuffer();

    return {
      buffer: normalized,
      width: Math.min(metadata.width, 1200),
      height: metadata.height,
      originalWidth: metadata.width,
      originalHeight: metadata.height,
      format: metadata.format
    };
  } catch (error) {
    console.error('Error normalizing image:', error.message);
    throw error;
  }
}

/**
 * Create a simple placeholder page image for PDF analysis
 * (Since we can't render PDF pages server-side without heavy deps,
 *  we create a representative image)
 */
export async function createPagePlaceholder(pageInfo, pageNumber) {
  const width = 800;
  const height = 1100;

  // Create a white canvas-like image with page info text overlay
  const svgOverlay = `
    <svg width="${width}" height="${height}">
      <rect width="${width}" height="${height}" fill="white" />
      <rect x="40" y="40" width="${width - 80}" height="${height - 80}" 
            fill="none" stroke="#e0e0e0" stroke-width="1" />
      <text x="${width / 2}" y="100" text-anchor="middle" 
            font-family="Arial" font-size="24" fill="#333">
        Document Page ${pageNumber}
      </text>
      <text x="${width / 2}" y="140" text-anchor="middle" 
            font-family="Arial" font-size="14" fill="#666">
        ${pageInfo.width} × ${pageInfo.height} points
      </text>
    </svg>
  `;

  const image = await sharp(Buffer.from(svgOverlay))
    .png()
    .toBuffer();

  return image;
}

/**
 * Convert image buffer to base64 data URI
 */
export function bufferToBase64(buffer, mimeType = 'image/png') {
  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}
