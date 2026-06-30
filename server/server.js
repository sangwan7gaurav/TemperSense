import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { extractAllFeatures } from './engines/featureExtractor.js';
import { classifyFraud } from './engines/fraudClassifier.js';
import { getExplanation } from './engines/aiExplanation.js';
import { getFeatureNames, featureVectorToCSVRow, getCSVHeader } from './engines/featureSchema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// File upload configuration
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/tiff',
      'image/webp'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '3.0.0', engine: 'TamperSense (Feature-Based ML Pipeline)' });
});

// ══════════════════════════════════════════════════════════════
// Main analysis endpoint — Feature-Based Architecture v3.0
// ══════════════════════════════════════════════════════════════
app.post('/api/analyze', upload.single('document'), async (req, res) => {
  const startTime = Date.now();

  if (!req.file) {
    return res.status(400).json({ error: 'No document file uploaded' });
  }

  const analysisId = uuidv4();
  const filePath = req.file.path;

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`🔬 TamperSense Analysis Started (Feature-Based v3.0)`);
  console.log(`   ID: ${analysisId}`);
  console.log(`   File: ${req.file.originalname}`);
  console.log(`   Size: ${(req.file.size / 1024).toFixed(1)} KB`);
  console.log(`${'═'.repeat(60)}`);

  try {
    const fileBuffer = fs.readFileSync(filePath);
    const fileExtension = path.extname(req.file.originalname).toLowerCase();
    const isPDF = fileExtension === '.pdf';

    // ── Phase 1: Extract features from all engines ──
    console.log('\n⏳ Phase 1: Running feature extraction engines...');
    const extraction = await extractAllFeatures(fileBuffer, req.file.originalname, isPDF);

    // ── Phase 2: Classify using fraud classifier ──
    console.log('\n📊 Phase 2: Running fraud classifier...');
    const classification = await classifyFraud(extraction.featureVector);

    // ── Phase 3: AI Explanation ──
    console.log('\n🧠 Phase 3: Generating AI explanation...');
    const aiExplanation = await getExplanation(classification.riskScore, classification.activeFeatures);

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

    // ── Build response (frontend-compatible) ──
    const findings = buildFindings(extraction.allFindings);
    const layerBreakdown = buildLayerBreakdown(extraction.engineDetails);

    const response = {
      id: analysisId,
      filename: req.file.originalname,
      fileSize: req.file.size,
      timestamp: new Date().toISOString(),
      analysisTime: `${elapsed}s`,

      // Risk assessment
      riskScore: classification.riskScore,
      riskCategory: classification.riskCategory,
      riskLevel: classification.riskLevel || classification.riskCategory?.toLowerCase(),
      fraudProbability: classification.fraudProbability,
      classificationMethod: classification.method,
      detectedCategories: classification.detectedCategories || [],
      riskProbabilities: classification.riskProbabilities || null,
      riskSummary: buildRiskSummary(classification, extraction),
      aiExplanation: aiExplanation,

      // Feature vector (for ML/debugging)
      featureVector: extraction.featureVector,

      // Frontend-compatible layer breakdown
      layers: {
        visualForensics: {
          findings: findings.filter(f => f.layer === 'visual'),
          metadata: extraction.visualData.metadata,
          error: null
        },
        semanticLogic: {
          findings: findings.filter(f => f.layer === 'semantic'),
          extractedText: extraction.textData.extractedText,
          tables: extraction.textData.tables,
          error: null
        },
        crossReference: {
          findings: findings.filter(f => f.layer === 'crossref'),
          entities: extraction.engineDetails.registry.lookupResults || [],
          error: null
        }
      },
      layerBreakdown,

      // Images for frontend
      pageImages: extraction.visualData.pageImages || [],
      elaImages: extraction.visualData.elaImages || [],

      // All findings flat
      allFindings: findings
    };

    console.log(`\n${'─'.repeat(60)}`);
    console.log(`📋 Risk Score: ${classification.riskScore}/100 (${classification.riskCategory})`);
    console.log(`📊 Method: ${classification.method}`);
    console.log(`🔢 Active features: ${classification.activeFeatures?.length || 0}/${getFeatureNames().length}`);
    console.log(`⏱️  Analysis completed in ${elapsed}s`);
    console.log(`📝 Total findings: ${findings.length}`);
    console.log(`${'─'.repeat(60)}\n`);

    // ── Append to training dataset CSV ──
    appendToDataset(extraction.featureVector, req.file.originalname);

    res.json(response);
  } catch (error) {
    console.error('❌ Analysis failed:', error);
    res.status(500).json({
      error: 'Analysis failed',
      message: error.message,
      id: analysisId
    });
  } finally {
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {
      console.warn('Could not clean up temp file:', e.message);
    }
  }
});

// ══════════════════════════════════════════════════════════════
// Training data endpoint — export feature dataset
// ══════════════════════════════════════════════════════════════
app.get('/api/dataset', (req, res) => {
  const datasetPath = path.join(__dirname, 'training', 'dataset.csv');
  if (!fs.existsSync(datasetPath)) {
    return res.status(404).json({ error: 'No dataset exists yet. Analyze some documents first.' });
  }
  const content = fs.readFileSync(datasetPath, 'utf-8');
  const lines = content.trim().split('\n');
  res.json({
    header: lines[0],
    rows: lines.length - 1,
    preview: lines.slice(0, 11).join('\n'),
    downloadPath: '/api/dataset/download'
  });
});

app.get('/api/dataset/download', (req, res) => {
  const datasetPath = path.join(__dirname, 'training', 'dataset.csv');
  if (!fs.existsSync(datasetPath)) {
    return res.status(404).json({ error: 'No dataset exists yet.' });
  }
  res.download(datasetPath, 'tampersense_dataset.csv');
});

// ══════════════════════════════════════════════════════════════
// Feature schema endpoint
// ══════════════════════════════════════════════════════════════
app.get('/api/schema', async (req, res) => {
  const { FEATURE_SCHEMA } = await import('./engines/featureSchema.js');
  res.json({ features: getFeatureNames(), schema: FEATURE_SCHEMA });
});

/**
 * Convert engine findings to frontend-compatible format
 */
function buildFindings(allFindings) {
  const ENGINE_TO_LAYER = {
    metadata: 'visual',
    visual: 'visual',
    financial: 'semantic',
    contradiction: 'semantic',
    registry: 'crossref'
  };
  const ENGINE_SEVERITY = {
    metadata: 'MEDIUM',
    financial: 'HIGH',
    registry: 'CRITICAL',
    contradiction: 'MEDIUM',
    visual: 'MEDIUM'
  };

  return allFindings.map((f, i) => ({
    id: `finding-${i}`,
    layer: ENGINE_TO_LAYER[f.engine] || 'semantic',
    type: `${f.engine}_check`,
    severity: ENGINE_SEVERITY[f.engine] || 'MEDIUM',
    title: `${f.engine.charAt(0).toUpperCase() + f.engine.slice(1)} Engine Finding`,
    description: f.finding,
    coordinates: null
  }));
}

/**
 * Build layer breakdown scores for frontend
 */
function buildLayerBreakdown(engineDetails) {
  const layers = {
    visual: { name: 'Visual Forensics (Pixel Check)', score: 0, findingsCount: 0 },
    semantic: { name: 'Semantic Logic (Context Check)', score: 0, findingsCount: 0 },
    crossref: { name: 'Cross-Reference (Database Check)', score: 0, findingsCount: 0 }
  };
  const engineLayerMap = {
    metadata: 'visual', visual: 'visual',
    financial: 'semantic', contradiction: 'semantic',
    registry: 'crossref'
  };

  for (const [engineName, detail] of Object.entries(engineDetails)) {
    const layerKey = engineLayerMap[engineName];
    if (layerKey && detail.flagReasons) {
      layers[layerKey].findingsCount += detail.flagReasons.length;
      layers[layerKey].score += detail.flagReasons.length * 15;
    }
  }
  for (const key of Object.keys(layers)) {
    layers[key].score = Math.min(100, layers[key].score);
  }
  return layers;
}

/**
 * Build human-readable risk summary
 */
function buildRiskSummary(classification, extraction) {
  const findings = extraction.allFindings;
  if (findings.length === 0) {
    return 'No suspicious indicators detected. Document appears genuine.';
  }

  const engineCounts = {};
  for (const f of findings) engineCounts[f.engine] = (engineCounts[f.engine] || 0) + 1;

  const parts = [`Risk score: ${classification.riskScore}/100 (${classification.riskCategory}).`];
  parts.push(`${findings.length} suspicious indicator(s) detected across ${Object.keys(engineCounts).length} engine(s).`);

  if (classification.activeFeatures && classification.activeFeatures.length > 0) {
    const topFeatures = classification.activeFeatures
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .map(f => f.feature.replace(/_/g, ' '));
    parts.push(`Key indicators: ${topFeatures.join(', ')}.`);
  }
  return parts.join(' ');
}

/**
 * Append feature vector to training dataset CSV
 */
function appendToDataset(featureVector, filename) {
  try {
    const trainingDir = path.join(__dirname, 'training');
    if (!fs.existsSync(trainingDir)) fs.mkdirSync(trainingDir, { recursive: true });

    const datasetPath = path.join(trainingDir, 'dataset.csv');
    const header = getCSVHeader(false) + ',filename';

    if (!fs.existsSync(datasetPath)) {
      fs.writeFileSync(datasetPath, header + '\n');
    }

    const row = featureVectorToCSVRow(featureVector, null) + `,${filename}`;
    fs.appendFileSync(datasetPath, row + '\n');
    console.log(`📄 Feature vector appended to dataset.csv`);
  } catch (e) {
    console.warn('Could not append to dataset:', e.message);
  }
}

// Error handling middleware
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'File too large. Maximum size is 20MB.' });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err.message && err.message.includes('Unsupported file type')) {
    return res.status(415).json({ error: err.message });
  }
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`🛡️  TamperSense Analysis Engine v3.0.0 (Feature-Based ML Pipeline)`);
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 API endpoint: POST http://localhost:${PORT}/api/analyze`);
  console.log(`📊 Dataset:      GET  http://localhost:${PORT}/api/dataset`);
  console.log(`🔧 Architecture: Engines → Features → Classifier → Score`);
  console.log(`${'═'.repeat(60)}\n`);
});
