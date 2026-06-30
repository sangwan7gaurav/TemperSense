/**
 * TamperSense — Mock Government/Bank Database (Expanded)
 * 
 * Simulates cross-referencing against external databases.
 * Contains both valid and known-fraudulent entries for demo purposes.
 * 
 * Includes dynamic generation for training dataset diversity.
 */

// ═══════════════════════════════════════════════════════════════
// Indian States & Districts for Registration Numbers
// ═══════════════════════════════════════════════════════════════
export const INDIAN_STATES = {
  'MH': { name: 'Maharashtra', cities: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad'] },
  'DL': { name: 'Delhi', cities: ['New Delhi', 'Dwarka', 'Rohini', 'Saket'] },
  'KA': { name: 'Karnataka', cities: ['Bangalore', 'Mysore', 'Hubli', 'Mangalore'] },
  'TN': { name: 'Tamil Nadu', cities: ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Trichy'] },
  'TS': { name: 'Telangana', cities: ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar'] },
  'UP': { name: 'Uttar Pradesh', cities: ['Lucknow', 'Noida', 'Agra', 'Varanasi', 'Kanpur', 'Ghaziabad'] },
  'RJ': { name: 'Rajasthan', cities: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer'] },
  'GJ': { name: 'Gujarat', cities: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar'] },
  'WB': { name: 'West Bengal', cities: ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur'] },
  'MP': { name: 'Madhya Pradesh', cities: ['Bhopal', 'Indore', 'Jabalpur', 'Gwalior'] },
  'KL': { name: 'Kerala', cities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'] },
  'PB': { name: 'Punjab', cities: ['Chandigarh', 'Ludhiana', 'Amritsar', 'Jalandhar'] },
  'HR': { name: 'Haryana', cities: ['Gurgaon', 'Faridabad', 'Panipat', 'Karnal'] },
  'BR': { name: 'Bihar', cities: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur'] },
  'OD': { name: 'Odisha', cities: ['Bhubaneswar', 'Cuttack', 'Rourkela'] },
  'AP': { name: 'Andhra Pradesh', cities: ['Visakhapatnam', 'Vijayawada', 'Tirupati', 'Guntur'] },
  'JH': { name: 'Jharkhand', cities: ['Ranchi', 'Jamshedpur', 'Dhanbad'] },
  'CG': { name: 'Chhattisgarh', cities: ['Raipur', 'Bhilai', 'Bilaspur'] },
  'AS': { name: 'Assam', cities: ['Guwahati', 'Silchar', 'Dibrugarh'] },
  'GA': { name: 'Goa', cities: ['Panaji', 'Margao', 'Vasco da Gama'] },
  'UK': { name: 'Uttarakhand', cities: ['Dehradun', 'Haridwar', 'Rishikesh'] },
  'HP': { name: 'Himachal Pradesh', cities: ['Shimla', 'Manali', 'Dharamshala'] },
  'JK': { name: 'Jammu & Kashmir', cities: ['Srinagar', 'Jammu'] },
  'MN': { name: 'Manipur', cities: ['Imphal'] },
  'ML': { name: 'Meghalaya', cities: ['Shillong'] },
  'MZ': { name: 'Mizoram', cities: ['Aizawl'] },
  'NL': { name: 'Nagaland', cities: ['Kohima', 'Dimapur'] },
  'SK': { name: 'Sikkim', cities: ['Gangtok'] }
};

// ═══════════════════════════════════════════════════════════════
// Name Pools (60+ names for diversity)
// ═══════════════════════════════════════════════════════════════
export const FIRST_NAMES = [
  'Rajesh', 'Priya', 'Venkatesh', 'Anita', 'Suresh', 'Kavitha', 'Amit',
  'Deepa', 'Vikram', 'Sunita', 'Mahesh', 'Lakshmi', 'Arun', 'Neha',
  'Sanjay', 'Pooja', 'Ramesh', 'Meena', 'Ashok', 'Divya', 'Prakash',
  'Sneha', 'Mohan', 'Ritu', 'Gopal', 'Swati', 'Harish', 'Anjali',
  'Dinesh', 'Pallavi', 'Karthik', 'Bhavna', 'Naresh', 'Shreya',
  'Manoj', 'Rekha', 'Vijay', 'Shalini', 'Ganesh', 'Nandini',
  'Ravi', 'Asha', 'Sunil', 'Geeta', 'Pramod', 'Jyoti',
  'Rakesh', 'Usha', 'Nikhil', 'Sapna', 'Pankaj', 'Aarti',
  'Sachin', 'Komal', 'Yogesh', 'Manisha', 'Ajay', 'Preeti',
  'Rohit', 'Vandana'
];

export const LAST_NAMES = [
  'Sharma', 'Nair', 'Rao', 'Desai', 'Mehta', 'Reddy', 'Patel',
  'Krishnan', 'Singh', 'Joshi', 'Gupta', 'Iyer', 'Kumar', 'Verma',
  'Agarwal', 'Mishra', 'Kapoor', 'Malhotra', 'Bose', 'Chatterjee',
  'Banerjee', 'Das', 'Sen', 'Ghosh', 'Mukherjee', 'Roy', 'Pillai',
  'Menon', 'Thakur', 'Chauhan', 'Pandey', 'Tiwari', 'Yadav',
  'Saxena', 'Srivastava', 'Tripathi', 'Bhat', 'Hegde', 'Kamath',
  'Kulkarni', 'Patil', 'Jain', 'Shah', 'Gandhi', 'Trivedi',
  'Bhatt', 'Parekh', 'Deshpande', 'Gokhale', 'Naidu'
];

// ═══════════════════════════════════════════════════════════════
// Static Database Entries (Core known entries)
// ═══════════════════════════════════════════════════════════════

// Valid property registration numbers
export const propertyRegistrations = {
  'PROP/2024/MH/001234': {
    status: 'VALID',
    owner: 'Rajesh Kumar Sharma',
    location: 'Mumbai, Maharashtra',
    registeredDate: '2024-01-15',
    type: 'Residential'
  },
  'PROP/2023/DL/005678': {
    status: 'VALID',
    owner: 'Priya Nair',
    location: 'New Delhi',
    registeredDate: '2023-06-20',
    type: 'Commercial'
  },
  'PROP/2022/KA/009012': {
    status: 'VALID',
    owner: 'Venkatesh Rao',
    location: 'Bangalore, Karnataka',
    registeredDate: '2022-11-03',
    type: 'Residential'
  },
  'PROP/2024/TN/003456': {
    status: 'REVOKED',
    owner: 'Disputed',
    location: 'Chennai, Tamil Nadu',
    registeredDate: '2024-03-10',
    type: 'Commercial',
    note: 'Registration revoked due to land dispute'
  },
  'PROP/2023/UP/007890': {
    status: 'FRAUDULENT',
    owner: 'Unknown',
    location: 'Lucknow, Uttar Pradesh',
    registeredDate: '2023-08-15',
    type: 'Residential',
    note: 'Known fraudulent registration number'
  }
};

// PAN number verification
export const panNumbers = {
  'ABCDE1234F': { status: 'VALID', name: 'Rajesh Kumar Sharma', type: 'Individual' },
  'FGHIJ5678K': { status: 'VALID', name: 'Priya Nair', type: 'Individual' },
  'KLMNO9012P': { status: 'VALID', name: 'Venkatesh Rao', type: 'Individual' },
  'PQRST3456U': { status: 'VALID', name: 'Acme Corp Ltd', type: 'Company' },
  'UVWXY7890Z': { status: 'FLAGGED', name: 'Unknown', type: 'Individual', note: 'PAN flagged for suspicious activity' },
  'ZZZZZ0000Z': { status: 'INVALID', name: 'N/A', note: 'Non-existent PAN number' }
};

// Auditor membership IDs (ICAI)
export const auditorIds = {
  'FCA-012345': { status: 'VALID', name: 'CA Suresh Mehta', firm: 'Mehta & Associates', since: '2005' },
  'ACA-067890': { status: 'VALID', name: 'CA Anita Desai', firm: 'Desai Audit Services', since: '2012' },
  'FCA-099999': { status: 'SUSPENDED', name: 'CA Vikram Gill', firm: 'Independent', since: '2008', note: 'Membership suspended for misconduct' },
  'ACA-000001': { status: 'INVALID', name: 'N/A', note: 'Fake auditor membership number' }
};

// Company registration numbers (CIN)
export const companyRegistrations = {
  'U12345MH2020PLC123456': { status: 'VALID', name: 'Acme Corp Ltd', state: 'Maharashtra', type: 'Private Limited', active: true },
  'L67890DL2018PLC654321': { status: 'VALID', name: 'BuildRight Infra Pvt Ltd', state: 'Delhi', type: 'Private Limited', active: true },
  'U11111KA2015PLC000000': { status: 'STRUCK_OFF', name: 'Ghost Corp Ltd', state: 'Karnataka', type: 'Private Limited', active: false, note: 'Company struck off register' }
};

// Aadhaar verification (partial, last 4 digits only for privacy)
export const aadhaarPartial = {
  '1234': { status: 'VALID', note: 'Partial match available' },
  '5678': { status: 'VALID', note: 'Partial match available' },
  '9999': { status: 'FLAGGED', note: 'Associated with multiple fraud reports' },
  '0000': { status: 'INVALID', note: 'Invalid Aadhaar number pattern' }
};

// ═══════════════════════════════════════════════════════════════
// Dynamic Generation Helpers (for dataset diversity)
// ═══════════════════════════════════════════════════════════════

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/**
 * Generate a valid PAN number in official format: AAAAA9999A
 * 4th char indicates holder type: P=Individual, C=Company, H=HUF, F=Firm
 */
export function generatePAN(type = 'Individual') {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const typeChar = type === 'Company' ? 'C' : type === 'HUF' ? 'H' : 'P';
  let pan = '';
  for (let i = 0; i < 3; i++) pan += alpha[randInt(0, 25)];
  pan += typeChar;
  pan += alpha[randInt(0, 25)];
  pan += String(randInt(1000, 9999));
  pan += alpha[randInt(0, 25)];
  return pan;
}

/**
 * Generate a valid property registration number
 * Format: PROP/YYYY/SS/NNNNNN
 */
export function generateRegistrationNumber(year, stateCode) {
  const num = String(randInt(100000, 999999));
  return `PROP/${year}/${stateCode}/${num}`;
}

/**
 * Generate a valid auditor membership ID
 * Format: FCA-NNNNNN or ACA-NNNNNN
 */
export function generateAuditorId(valid = true) {
  const prefix = Math.random() < 0.5 ? 'FCA' : 'ACA';
  if (valid) {
    return `${prefix}-${String(randInt(100000, 999999))}`;
  }
  // Invalid patterns
  const badPatterns = [
    `${prefix}-000001`, `${prefix}-099999`, `${prefix}-111111`,
    `${prefix}-000000`, `${prefix}-999999`
  ];
  return pick(badPatterns);
}

/**
 * Generate a full Indian name from pools
 */
export function generateName() {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  // 30% chance of middle name
  if (Math.random() < 0.3) {
    const middle = pick(FIRST_NAMES.filter(n => n !== first));
    return `${first} ${middle} ${last}`;
  }
  return `${first} ${last}`;
}

/**
 * Get a random state and city
 */
export function getRandomLocation() {
  const stateCodes = Object.keys(INDIAN_STATES);
  const stateCode = pick(stateCodes);
  const state = INDIAN_STATES[stateCode];
  const city = pick(state.cities);
  return { stateCode, stateName: state.name, city, full: `${city}, ${state.name}` };
}

/**
 * Generate a random date between start and end
 */
export function generateDate(startYear = 2023, endYear = 2025) {
  const start = new Date(startYear, 0, 1);
  const end = new Date(endYear, 11, 31);
  const timestamp = start.getTime() + Math.random() * (end.getTime() - start.getTime());
  return new Date(timestamp);
}

// ═══════════════════════════════════════════════════════════════
// Lists of valid/invalid entities for training
// ═══════════════════════════════════════════════════════════════

// Pre-generate pools of valid entities for the training dataset
const _validRegPool = [];
const _validPanPool = [];
const _validAuditorPool = [];

// Generate 200 valid registrations
for (let i = 0; i < 200; i++) {
  const loc = getRandomLocation();
  const year = randInt(2022, 2025);
  const regNo = generateRegistrationNumber(year, loc.stateCode);
  _validRegPool.push(regNo);
  propertyRegistrations[regNo] = {
    status: 'VALID',
    owner: generateName(),
    location: loc.full,
    registeredDate: generateDate(year, year).toISOString().split('T')[0],
    type: pick(['Residential', 'Commercial', 'Agricultural'])
  };
}

// Generate 100 valid PANs
for (let i = 0; i < 100; i++) {
  const pan = generatePAN();
  _validPanPool.push(pan);
  panNumbers[pan] = { status: 'VALID', name: generateName(), type: 'Individual' };
}

// Generate 30 valid auditors
for (let i = 0; i < 30; i++) {
  const aud = generateAuditorId(true);
  _validAuditorPool.push(aud);
  auditorIds[aud] = {
    status: 'VALID',
    name: `CA ${generateName()}`,
    firm: `${pick(LAST_NAMES)} & Associates`,
    since: String(randInt(2000, 2020))
  };
}

// Add some bad entries to the dynamic pools
const _badRegPool = [];
for (let i = 0; i < 30; i++) {
  const loc = getRandomLocation();
  const year = randInt(2022, 2025);
  const regNo = generateRegistrationNumber(year, loc.stateCode);
  _badRegPool.push(regNo);
  const status = pick(['REVOKED', 'FRAUDULENT', 'INVALID', 'SUSPENDED']);
  propertyRegistrations[regNo] = {
    status,
    owner: status === 'FRAUDULENT' ? 'Unknown' : 'Disputed',
    location: loc.full,
    registeredDate: generateDate(year, year).toISOString().split('T')[0],
    type: pick(['Residential', 'Commercial']),
    note: `Registration ${status.toLowerCase()} — flagged in database`
  };
}

const _badPanPool = [];
for (let i = 0; i < 20; i++) {
  const pan = generatePAN();
  _badPanPool.push(pan);
  panNumbers[pan] = {
    status: pick(['FLAGGED', 'INVALID', 'SUSPENDED']),
    name: 'Unknown',
    type: 'Individual',
    note: 'PAN flagged for suspicious activity'
  };
}

const _badAuditorPool = [];
for (let i = 0; i < 10; i++) {
  const aud = generateAuditorId(false);
  _badAuditorPool.push(aud);
  auditorIds[aud] = {
    status: pick(['SUSPENDED', 'INVALID', 'REVOKED']),
    name: 'N/A',
    note: 'Auditor membership invalid or suspended'
  };
}

// Export pools for use by dataset generator
export const VALID_REGISTRATIONS = Object.keys(propertyRegistrations).filter(k => propertyRegistrations[k].status === 'VALID');
export const BAD_REGISTRATIONS = Object.keys(propertyRegistrations).filter(k => propertyRegistrations[k].status !== 'VALID');
export const VALID_PANS = Object.keys(panNumbers).filter(k => panNumbers[k].status === 'VALID');
export const BAD_PANS = Object.keys(panNumbers).filter(k => panNumbers[k].status !== 'VALID');
export const VALID_AUDITORS = Object.keys(auditorIds).filter(k => auditorIds[k].status === 'VALID');
export const BAD_AUDITORS = Object.keys(auditorIds).filter(k => auditorIds[k].status !== 'VALID');

// Legitimate PDF producers
export const LEGIT_PRODUCERS = [
  'Adobe Acrobat Pro DC', 'Microsoft Word', 'Adobe InDesign',
  'LibreOffice', 'Google Docs', 'Adobe Acrobat Reader',
  'Microsoft Office', 'Apple Preview', 'Foxit Reader'
];

// Suspicious PDF producers
export const SUSPICIOUS_PRODUCERS = [
  'PDFtk - A Handy Tool for Manipulating PDF Documents',
  'iTextSharp 5.5.13', 'Nitro Pro 13', 'Sejda SDK',
  'PDF-Shuffler', 'PDFill PDF Editor', 'Smallpdf',
  'PDF24 Creator', 'Inkscape 1.2', 'GIMP 2.10'
];

/**
 * Look up an entity in the mock database
 */
export function lookupEntity(type, value) {
  const databases = {
    'property_registration': propertyRegistrations,
    'pan': panNumbers,
    'auditor_id': auditorIds,
    'company_cin': companyRegistrations,
    'aadhaar': aadhaarPartial
  };

  const db = databases[type];
  if (!db) {
    return { status: 'UNKNOWN_TYPE', message: `No database for type: ${type}` };
  }

  const record = db[value];
  if (!record) {
    return { status: 'NOT_FOUND', message: `No record found for ${type}: ${value}` };
  }

  return { ...record, lookupType: type, lookupValue: value };
}
