/**
 * TamperSense — JSON-First Dataset Generator
 * 
 * Generates structured JSON records with rich labels BEFORE PDF rendering.
 * This gives perfectly labeled data with precise knowledge of altered fields.
 * 
 * Output: training/dataset_manifest.json
 * 
 * Tiers:
 *   - genuine (400): Perfectly consistent documents
 *   - adversarial_genuine (200): Look suspicious but are valid
 *   - low (300): 1 subtle anomaly
 *   - medium (300): 2 independent anomalies
 *   - high (300): 3-5 fraud indicators
 *   - critical (300): 4-8 fraud patterns across categories
 * 
 * Usage: node training/generateDataset.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateName, generatePAN, generateRegistrationNumber, generateAuditorId,
  generateDate, getRandomLocation, FIRST_NAMES, LAST_NAMES,
  VALID_REGISTRATIONS, BAD_REGISTRATIONS, VALID_PANS, BAD_PANS,
  VALID_AUDITORS, BAD_AUDITORS, LEGIT_PRODUCERS, SUSPICIOUS_PRODUCERS,
  INDIAN_STATES
} from '../data/mockDatabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OUTPUT_FILE = path.join(__dirname, 'dataset_manifest.json');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const roundAmt = (min, max) => Math.round(randInt(min, max) / 1000) * 1000;

// Track used combinations to prevent duplicates
const usedCombinations = new Set();
const usedRegNumbers = new Set();

// ═══════════════════════════════════════════════════════════════
// Property Types & Legal Clauses for diversity
// ═══════════════════════════════════════════════════════════════
const PROPERTY_TYPES = ['Residential', 'Commercial', 'Agricultural'];
const OPTIONAL_CLAUSES = [
  'Subject to existing tenancy agreements.',
  'Property sold on as-is-where-is basis.',
  'Possession to be handed over within 30 days of registration.',
  'All encumbrances cleared as of date of execution.',
  'Subject to approval from local municipal authority.',
  'Buyer has inspected the property and is satisfied.',
  'This deed supersedes all prior agreements between parties.',
  'No pending litigation on the said property.',
  'Seller warrants clear and marketable title.',
  'Property is free from all liens and charges.',
  'Transfer charges to be borne by the buyer.',
  'Maintenance charges applicable as per society norms.',
  'NOC from housing society obtained and attached.',
  'Conversion charges paid and receipt attached.',
  'Property falls under Green Zone as per master plan.'
];
const LEGAL_REFS = [
  'Indian Registration Act, 1908',
  'Transfer of Property Act, 1882',
  'Indian Stamp Act, 1899',
  'Real Estate (Regulation and Development) Act, 2016',
  'Registration Act Section 17',
  'Indian Contract Act, 1872'
];

// ═══════════════════════════════════════════════════════════════
// Base Document Generator (Genuine)
// ═══════════════════════════════════════════════════════════════
function generateBaseDocument(id) {
  const seller = generateName();
  const buyer = generateName();
  const loc = getRandomLocation();
  const propType = pick(PROPERTY_TYPES);
  const baseValue = roundAmt(1500000, 30000000); // ₹15L to ₹3Cr
  const stampDuty = Math.round(baseValue * 0.06);
  const regCharges = Math.round(baseValue * 0.01);
  const legalFees = roundAmt(15000, 50000);
  const grandTotal = baseValue + stampDuty + regCharges + legalFees;
  
  const saleDate = generateDate(2023, 2025);
  const regDate = new Date(saleDate.getTime() + randInt(1, 15) * 86400000);
  const year = saleDate.getFullYear();
  const regNo = generateRegistrationNumber(year, loc.stateCode);
  
  const sellerPan = pick(VALID_PANS);
  const buyerPan = pick(VALID_PANS.filter(p => p !== sellerPan));
  const auditor = pick(VALID_AUDITORS);
  
  const cDate = new Date(saleDate.getTime() - randInt(1, 5) * 86400000);
  const mDate = new Date(cDate.getTime() + randInt(1, 30) * 86400000);
  
  const numClauses = randInt(1, 4);
  const shuffled = [...OPTIONAL_CLAUSES].sort(() => Math.random() - 0.5);
  const clauses = shuffled.slice(0, numClauses);
  const legalRef = pick(LEGAL_REFS);

  return {
    id,
    seller, buyer,
    sellerPan, buyerPan,
    registrationNo: regNo,
    saleDate: saleDate.toISOString().split('T')[0],
    registrationDate: regDate.toISOString().split('T')[0],
    location: loc,
    propertyType: propType,
    propertyAddress: `Plot No. ${randInt(1, 500)}, ${pick(['Sector', 'Block', 'Ward', 'Phase'])} ${randInt(1, 50)}, ${loc.city}`,
    baseValue, stampDuty, regCharges, legalFees, grandTotal,
    stampDutyPercent: 6, regChargesPercent: 1,
    auditorId: auditor,
    producer: pick(LEGIT_PRODUCERS),
    creationDate: cDate.toISOString(),
    modificationDate: mDate.toISOString(),
    pageSize: [595, 842], // A4
    clauses, legalRef,
    annexure: null,
    title: `Property Sale Deed - ${loc.city}`,
    // Labels
    risk_level: 'genuine',
    fraud_categories: [],
    affected_fields: [],
    anomaly_count: 0,
    is_adversarial_genuine: false
  };
}

// ═══════════════════════════════════════════════════════════════
// Fraud Injection Functions (one per category)
// ═══════════════════════════════════════════════════════════════

const FRAUD_INJECTORS = {
  financial: [
    (doc) => {
      // Stamp duty off by 2-5%
      const wrongPct = pick([4, 5, 7, 8, 9, 10]);
      doc.stampDuty = Math.round(doc.baseValue * (wrongPct / 100));
      doc.grandTotal = doc.baseValue + doc.stampDuty + doc.regCharges + doc.legalFees;
      doc.affected_fields.push('stamp_duty');
      return `Stamp duty at ${wrongPct}% instead of 6%`;
    },
    (doc) => {
      // Registration charge miscalculated
      const wrongPct = pick([2, 3, 0.5, 1.5]);
      doc.regCharges = Math.round(doc.baseValue * (wrongPct / 100));
      doc.grandTotal = doc.baseValue + doc.stampDuty + doc.regCharges + doc.legalFees;
      doc.affected_fields.push('registration_fee');
      return 'Registration charge miscalculated';
    },
    (doc) => {
      // Grand total incorrect (doesn't match sum)
      doc.grandTotal += roundAmt(50000, 500000) * (Math.random() < 0.5 ? 1 : -1);
      doc.affected_fields.push('grand_total');
      return 'Grand total does not match sum of items';
    },
    (doc) => {
      // Missing stamp duty entirely
      doc.stampDuty = 0;
      doc.grandTotal = doc.baseValue + doc.regCharges + doc.legalFees;
      doc.affected_fields.push('stamp_duty');
      return 'Missing stamp duty';
    },
    (doc) => {
      // Missing registration charges
      doc.regCharges = 0;
      doc.grandTotal = doc.baseValue + doc.stampDuty + doc.legalFees;
      doc.affected_fields.push('registration_fee');
      return 'Missing registration charges';
    },
    (doc) => {
      // Suspiciously round base value
      doc.baseValue = roundAmt(10000000, 50000000);
      // Don't recalculate — creates compound error
      doc.affected_fields.push('base_value');
      return 'Suspiciously inflated round base value without recalculation';
    }
  ],

  identity: [
    (doc) => {
      doc.sellerPan = pick(BAD_PANS);
      doc.affected_fields.push('seller_pan');
      return 'Seller PAN is flagged/invalid';
    },
    (doc) => {
      doc.buyerPan = pick(BAD_PANS);
      doc.affected_fields.push('buyer_pan');
      return 'Buyer PAN is flagged/invalid';
    },
    (doc) => {
      // PAN format violation
      doc.sellerPan = 'ZZZZZ0000Z';
      doc.affected_fields.push('seller_pan');
      return 'Seller PAN is a known invalid number';
    },
    (doc) => {
      // Buyer appears with different name in annexure
      doc.annexure = {
        buyerName: generateName(),
        note: 'Buyer name differs from main deed'
      };
      doc.affected_fields.push('buyer_name');
      return 'Buyer name differs in annexure';
    }
  ],

  registry: [
    (doc) => {
      doc.registrationNo = pick(BAD_REGISTRATIONS);
      doc.affected_fields.push('registration_id');
      return 'Registration number is revoked/fraudulent';
    },
    (doc) => {
      // Duplicate registration (reuse one already used)
      if (usedRegNumbers.size > 0) {
        doc.registrationNo = pick([...usedRegNumbers]);
        doc.affected_fields.push('registration_id');
        return 'Duplicate registration number';
      }
      doc.registrationNo = pick(BAD_REGISTRATIONS);
      doc.affected_fields.push('registration_id');
      return 'Registration number flagged';
    },
    (doc) => {
      // Wrong state code (mismatch location vs registration)
      const wrongState = pick(Object.keys(INDIAN_STATES).filter(s => s !== doc.location.stateCode));
      const parts = doc.registrationNo.split('/');
      parts[2] = wrongState;
      doc.registrationNo = parts.join('/');
      doc.affected_fields.push('registration_id', 'state_code');
      return 'State code in registration does not match property location';
    },
    (doc) => {
      doc.auditorId = pick(BAD_AUDITORS);
      doc.affected_fields.push('auditor_id');
      return 'Auditor membership invalid/suspended';
    }
  ],

  temporal: [
    (doc) => {
      // Registration before sale
      const sale = new Date(doc.saleDate);
      doc.registrationDate = new Date(sale.getTime() - randInt(30, 365) * 86400000).toISOString().split('T')[0];
      doc.affected_fields.push('registration_date');
      return 'Registration date is before sale date';
    },
    (doc) => {
      // Future dates
      const future = new Date(Date.now() + randInt(30, 365) * 86400000);
      doc.saleDate = future.toISOString().split('T')[0];
      doc.registrationDate = new Date(future.getTime() + 7 * 86400000).toISOString().split('T')[0];
      doc.creationDate = future.toISOString();
      doc.modificationDate = new Date(future.getTime() + 86400000).toISOString();
      doc.affected_fields.push('sale_date', 'creation_date');
      return 'Document contains future dates';
    },
    (doc) => {
      // Impossible date (Feb 30)
      doc.saleDate = `2024-02-30`;
      doc.affected_fields.push('sale_date');
      return 'Impossible date (Feb 30)';
    },
    (doc) => {
      // Creation after modification
      const mod = new Date(doc.modificationDate);
      doc.creationDate = new Date(mod.getTime() + randInt(30, 180) * 86400000).toISOString();
      doc.affected_fields.push('creation_date', 'modification_date');
      return 'PDF creation date is after modification date';
    }
  ],

  logical: [
    (doc) => {
      // Residential described as commercial
      doc.propertyType = 'Residential';
      doc.clauses.push('The commercial property is leased for business purposes.');
      doc.affected_fields.push('property_type');
      return 'Residential property described as commercial in clauses';
    },
    (doc) => {
      // Agricultural in metro zone
      doc.propertyType = 'Agricultural';
      doc.location = { ...doc.location, city: pick(['Mumbai', 'Delhi', 'Bangalore', 'Chennai']) };
      doc.propertyAddress = `Plot No. ${randInt(1,100)}, ${doc.location.city} Metropolitan Zone`;
      doc.affected_fields.push('property_type', 'location');
      return 'Agricultural property in metropolitan zone';
    },
    (doc) => {
      // Property type stated twice differently
      doc.propertyType = 'Residential and Commercial grade';
      doc.affected_fields.push('property_type');
      return 'Contradictory property type statement';
    },
    (doc) => {
      // Contradictory terms
      doc.clauses.push('This secured loan for the unsecured property with fixed rate and floating rate adjustments.');
      doc.affected_fields.push('clauses');
      return 'Contradictory legal terms in clauses';
    }
  ],

  metadata: [
    (doc) => {
      doc.producer = pick(SUSPICIOUS_PRODUCERS);
      doc.affected_fields.push('producer');
      return 'Suspicious PDF producer software';
    },
    (doc) => {
      // Different page sizes
      doc.pageSize = [612, 792]; // Letter instead of A4
      doc.affected_fields.push('page_size');
      return 'Non-standard page size (Letter vs A4)';
    },
    (doc) => {
      // Missing metadata
      doc.producer = '';
      doc.title = '';
      doc.affected_fields.push('metadata');
      return 'Missing critical metadata fields';
    },
    (doc) => {
      // Multi-page with different sizes
      doc.pageSize = [595, 842];
      doc.annexurePageSize = [612, 792];
      doc.annexure = { ...(doc.annexure || {}), content: 'ANNEXURE A - Additional Details', differentSize: true };
      doc.affected_fields.push('page_size');
      return 'Annexure page has different dimensions';
    }
  ],

  semantic: [
    (doc) => {
      // Annexure contradicts deed
      doc.annexure = {
        propertyType: doc.propertyType === 'Residential' ? 'Commercial' : 'Residential',
        note: 'Property type in annexure contradicts main deed'
      };
      doc.affected_fields.push('annexure');
      return 'Annexure contradicts main deed property type';
    },
    (doc) => {
      // Wrong legal reference
      doc.legalRef = 'Companies Act, 2013 Section 45';
      doc.affected_fields.push('legal_reference');
      return 'Inapplicable legal reference for property deed';
    },
    (doc) => {
      // Different seller in annexure
      doc.annexure = {
        sellerName: generateName(),
        note: 'Seller name differs from main deed'
      };
      doc.affected_fields.push('seller_name');
      return 'Seller name changes in annexure';
    },
    (doc) => {
      // Conflicting address
      const otherLoc = getRandomLocation();
      doc.annexure = {
        address: `${otherLoc.city}, ${otherLoc.stateName}`,
        note: 'Address in annexure does not match main deed'
      };
      doc.affected_fields.push('address');
      return 'Conflicting address in annexure';
    }
  ],

  formatting: [
    (doc) => {
      // Draft watermark
      doc.draftWatermark = true;
      doc.affected_fields.push('watermark');
      return 'Document contains DRAFT watermark';
    },
    (doc) => {
      // Random capitalization in title
      doc.title = 'pROPERTY sALE dEED';
      doc.affected_fields.push('formatting');
      return 'Suspicious random capitalization';
    },
    (doc) => {
      // OCR-like mistakes in seller name
      const chars = doc.seller.split('');
      const idx = randInt(1, chars.length - 2);
      chars[idx] = pick(['0', '1', 'l', 'I', 'O']);
      doc.seller = chars.join('');
      doc.affected_fields.push('seller_name');
      return 'OCR-like character substitution in name';
    }
  ]
};

const ALL_CATEGORIES = Object.keys(FRAUD_INJECTORS);

function injectFraud(doc, category) {
  const injectors = FRAUD_INJECTORS[category];
  const injector = pick(injectors);
  return injector(doc);
}

// ═══════════════════════════════════════════════════════════════
// Adversarial Genuine Generator
// ═══════════════════════════════════════════════════════════════
function makeAdversarialGenuine(doc) {
  doc.is_adversarial_genuine = true;
  const irregularities = [];

  // Pick 1-3 harmless irregularities
  const options = [
    () => { doc.legalFees = 0; irregularities.push('zero_legal_fee'); },
    () => { doc.baseValue = roundAmt(25000000, 30000000); doc.stampDuty = Math.round(doc.baseValue * 0.06); doc.regCharges = Math.round(doc.baseValue * 0.01); doc.grandTotal = doc.baseValue + doc.stampDuty + doc.regCharges + doc.legalFees; irregularities.push('high_value'); },
    () => { doc.baseValue = roundAmt(1500000, 2000000); doc.stampDuty = Math.round(doc.baseValue * 0.06); doc.regCharges = Math.round(doc.baseValue * 0.01); doc.grandTotal = doc.baseValue + doc.stampDuty + doc.regCharges + doc.legalFees; irregularities.push('low_value'); },
    () => { doc.buyer = `${pick(FIRST_NAMES)} ${pick(FIRST_NAMES)} ${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`; irregularities.push('long_name'); },
    () => { doc.propertyAddress = `${doc.propertyAddress}, Near ${pick(['Temple', 'School', 'Hospital', 'Market', 'Park', 'Railway Station', 'Bus Stand'])}, Behind ${pick(['Municipal Office', 'Police Station', 'Post Office'])}, ${doc.location.full}`; irregularities.push('long_address'); },
    () => { doc.clauses = []; irregularities.push('no_clauses'); },
    () => { const numClauses = randInt(5, 10); const shuffled = [...OPTIONAL_CLAUSES].sort(() => Math.random() - 0.5); doc.clauses = shuffled.slice(0, numClauses); irregularities.push('many_clauses'); },
    () => { doc.auditorId = generateAuditorId(true); irregularities.push('unusual_auditor_code'); },
    () => { doc.annexure = { content: 'ANNEXURE A\n\nSchedule of Property\n\nDetailed survey map and boundary description attached.\n\nWitness signatures on following pages.', note: 'Multi-page annexure' }; irregularities.push('multi_page_annexure'); }
  ];

  const shuffled = options.sort(() => Math.random() - 0.5);
  const count = randInt(1, 3);
  for (let i = 0; i < count && i < shuffled.length; i++) {
    shuffled[i]();
  }

  // Recalculate to ensure consistency
  if (!irregularities.includes('high_value') && !irregularities.includes('low_value')) {
    doc.grandTotal = doc.baseValue + doc.stampDuty + doc.regCharges + doc.legalFees;
  }

  return irregularities;
}

// ═══════════════════════════════════════════════════════════════
// Main Generator
// ═══════════════════════════════════════════════════════════════
function main() {
  console.log('🏗️  TamperSense — JSON-First Dataset Generator');
  console.log('   Generating structured records with rich labels...\n');

  const records = [];
  let id = 0;

  // ── Tier 1: Standard Genuine (400) ──
  console.log('📄 Generating 400 standard genuine documents...');
  for (let i = 0; i < 400; i++) {
    const doc = generateBaseDocument(id++);
    usedRegNumbers.add(doc.registrationNo);
    records.push(doc);
  }

  // ── Tier 2: Adversarial Genuine (200) ──
  console.log('🎭 Generating 200 adversarial genuine documents...');
  for (let i = 0; i < 200; i++) {
    const doc = generateBaseDocument(id++);
    const irregularities = makeAdversarialGenuine(doc);
    doc._adversarial_notes = irregularities;
    usedRegNumbers.add(doc.registrationNo);
    records.push(doc);
  }

  // ── Tier 3: Low Risk Fraud (300) — 1 anomaly ──
  console.log('⚠️  Generating 300 low-risk fraud documents...');
  for (let i = 0; i < 300; i++) {
    const doc = generateBaseDocument(id++);
    doc.risk_level = 'low';
    const category = pick(ALL_CATEGORIES);
    const desc = injectFraud(doc, category);
    doc.fraud_categories = [category];
    doc.anomaly_count = 1;
    doc._fraud_descriptions = [desc];
    usedRegNumbers.add(doc.registrationNo);
    records.push(doc);
  }

  // ── Tier 4: Medium Risk Fraud (300) — 2 anomalies ──
  console.log('🔶 Generating 300 medium-risk fraud documents...');
  for (let i = 0; i < 300; i++) {
    const doc = generateBaseDocument(id++);
    doc.risk_level = 'medium';
    const cats = [...ALL_CATEGORIES].sort(() => Math.random() - 0.5).slice(0, 2);
    const descs = [];
    for (const cat of cats) {
      descs.push(injectFraud(doc, cat));
    }
    doc.fraud_categories = [...new Set(cats)];
    doc.anomaly_count = 2;
    doc._fraud_descriptions = descs;
    usedRegNumbers.add(doc.registrationNo);
    records.push(doc);
  }

  // ── Tier 5: High Risk Fraud (300) — 3-5 anomalies ──
  console.log('🔴 Generating 300 high-risk fraud documents...');
  for (let i = 0; i < 300; i++) {
    const doc = generateBaseDocument(id++);
    doc.risk_level = 'high';
    const numAnom = randInt(3, 5);
    const cats = [...ALL_CATEGORIES].sort(() => Math.random() - 0.5).slice(0, numAnom);
    const descs = [];
    for (const cat of cats) {
      descs.push(injectFraud(doc, cat));
    }
    doc.fraud_categories = [...new Set(cats)];
    doc.anomaly_count = numAnom;
    doc._fraud_descriptions = descs;
    usedRegNumbers.add(doc.registrationNo);
    records.push(doc);
  }

  // ── Tier 6: Critical/Mixed Fraud (300) — 4-8 anomalies ──
  console.log('💀 Generating 300 critical/mixed fraud documents...');
  for (let i = 0; i < 300; i++) {
    const doc = generateBaseDocument(id++);
    doc.risk_level = 'critical';
    const numAnom = randInt(4, 8);
    // Can repeat categories with different injectors
    const descs = [];
    const cats = [];
    for (let j = 0; j < numAnom; j++) {
      const cat = pick(ALL_CATEGORIES);
      cats.push(cat);
      descs.push(injectFraud(doc, cat));
    }
    doc.fraud_categories = [...new Set(cats)];
    doc.anomaly_count = numAnom;
    doc._fraud_descriptions = descs;
    usedRegNumbers.add(doc.registrationNo);
    records.push(doc);
  }

  // Write manifest
  const manifest = {
    generated_at: new Date().toISOString(),
    total_records: records.length,
    distribution: {
      genuine: records.filter(r => r.risk_level === 'genuine' && !r.is_adversarial_genuine).length,
      adversarial_genuine: records.filter(r => r.is_adversarial_genuine).length,
      low: records.filter(r => r.risk_level === 'low').length,
      medium: records.filter(r => r.risk_level === 'medium').length,
      high: records.filter(r => r.risk_level === 'high').length,
      critical: records.filter(r => r.risk_level === 'critical').length
    },
    records
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(manifest, null, 2));

  console.log(`\n✅ Manifest generated: ${OUTPUT_FILE}`);
  console.log(`   Total records: ${records.length}`);
  console.log('   Distribution:', JSON.stringify(manifest.distribution, null, 2));
  console.log('\n   Next step: node training/renderPDFs.js');
}

main();
