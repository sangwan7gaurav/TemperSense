# TamperSense — AI Forensic Document Analysis Engine

A multi-layered AI forensic engine that analyzes uploaded legal documents, acting as an automated digital investigator to speed up secure underwriting. The prototype includes a stunning underwriter dashboard that highlights tampered sections and generates risk summaries.

## User Review Required

> [!IMPORTANT]
> **LLM API Key**: The Semantic Logic layer uses an LLM for logical consistency checks. The plan uses **Google Gemini API** (free tier available). Please confirm if you'd prefer a different LLM provider (OpenAI, etc.) or if a simulated/mock LLM response is acceptable for the hackathon prototype.

> [!WARNING]
> **Scope for Hackathon**: This is a prototype. Some forensic checks (font glyph analysis, deep CNN tamper detection) require trained ML models. The plan uses achievable techniques (ELA, metadata analysis, OCR + LLM reasoning) that produce real, demonstrable results. Cross-referencing uses a **mock database** to simulate government/bank lookups.

## Open Questions

1. **LLM Provider**: Should we use Google Gemini API, OpenAI, or mock LLM responses for the semantic logic layer?
2. **Sample Documents**: Do you have sample forged/legitimate PDFs for testing, or should I create synthetic test documents?
3. **Deployment**: Is this purely local (localhost) for the hackathon demo, or do you need deployment instructions?

---

## Architecture Overview

```mermaid
graph TB
    subgraph Frontend["Frontend (Vite + Vanilla JS)"]
        UI[Underwriter Dashboard]
        Upload[Document Upload Zone]
        Viewer[Document Viewer + Annotations]
        Report[Risk Summary Panel]
    end

    subgraph Backend["Backend (Node.js + Express)"]
        API[REST API Gateway]
        
        subgraph Layer1["Layer 1: Visual Forensics"]
            ELA[Error Level Analysis]
            META[Metadata Inspector]
            FONT[Font Consistency Check]
        end
        
        subgraph Layer2["Layer 2: Semantic Logic"]
            OCR[OCR Engine - Tesseract]
            LLM[LLM Reasoning - Gemini]
            CALC[Mathematical Verifier]
        end
        
        subgraph Layer3["Layer 3: Cross-Reference"]
            ENTITY[Entity Extractor]
            DB[Mock Gov/Bank Database]
        end
    end

    UI --> API
    Upload --> API
    API --> Layer1
    API --> Layer2
    API --> Layer3
    Layer1 --> Report
    Layer2 --> Report
    Layer3 --> Report
```

### Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Vite + Vanilla JS + CSS | Underwriter dashboard SPA |
| Backend | Node.js + Express | API server, analysis orchestration |
| Visual Forensics | Sharp, pdf-lib, Canvas API | ELA, metadata extraction, image analysis |
| OCR | Tesseract.js (Node) | Text & table extraction from documents |
| LLM | Google Gemini API | Semantic reasoning & consistency checks |
| Cross-Reference | In-memory mock DB | Simulated gov/bank entity verification |
| File Handling | Multer | File upload management |

---

## Proposed Changes

### Component 1: Project Scaffolding

#### [NEW] Architecture & file structure docs

- `e:\_project\hackathon\ARCHITECTURE.txt` — Full architecture description
- `e:\_project\hackathon\FILE_STRUCTURE.txt` — Complete file tree

#### [NEW] Project config files

- `e:\_project\hackathon\package.json` — Root package.json with workspaces
- `e:\_project\hackathon\server\package.json` — Backend dependencies
- `e:\_project\hackathon\client\package.json` — Frontend (Vite) dependencies

---

### Component 2: Backend — Analysis Engine (`server/`)

#### [NEW] [server.js](file:///e:/_project/hackathon/server/server.js)
Express server entry point. Sets up routes, CORS, file upload handling via Multer, and orchestrates all three analysis layers.

#### [NEW] [analyzers/visualForensics.js](file:///e:/_project/hackathon/server/analyzers/visualForensics.js)
**Layer 1 — Pixel Check:**
- **Error Level Analysis (ELA)**: Converts uploaded document pages to JPEG, re-compresses at lower quality, computes pixel-level differences. Bright spots in the difference map indicate potential tampering.
- **Metadata Inspector**: Extracts PDF creation/modification dates, author, producer software. Flags mismatches (e.g., creation date after modification date, suspicious software like "Adobe Acrobat Pro edited").
- **Font Consistency**: Analyzes embedded fonts in the PDF. Flags documents with unusual font mixing or non-standard font substitutions.
- Returns: tamper regions (bounding boxes), metadata anomalies, confidence scores.

#### [NEW] [analyzers/semanticLogic.js](file:///e:/_project/hackathon/server/analyzers/semanticLogic.js)
**Layer 2 — Context Check:**
- Uses Tesseract.js to OCR document pages into text and detect table structures via bounding box analysis.
- Sends extracted text/tables to Gemini LLM with a forensic prompt asking it to: verify mathematical totals, check date consistency, identify logical contradictions, flag unusual patterns.
- Returns: list of inconsistencies, recalculated values, confidence assessment.

#### [NEW] [analyzers/crossReference.js](file:///e:/_project/hackathon/server/analyzers/crossReference.js)
**Layer 3 — Database Check:**
- Extracts entities using regex + LLM (property registration numbers, PAN/Aadhaar numbers, auditor IDs, company registration numbers).
- Checks against a mock government/bank database with known-good entries and known-bad entries.
- Returns: entity match results, verification status, mismatch details.

#### [NEW] [analyzers/riskEngine.js](file:///e:/_project/hackathon/server/analyzers/riskEngine.js)
Aggregates results from all three layers, computes an overall **Risk Score** (0-100), categorizes as LOW/MEDIUM/HIGH/CRITICAL, and generates a human-readable **Risk Summary** explaining each finding.

#### [NEW] [data/mockDatabase.js](file:///e:/_project/hackathon/server/data/mockDatabase.js)
Mock database with sample property registration numbers, auditor IDs, company details for cross-referencing.

#### [NEW] [utils/pdfProcessor.js](file:///e:/_project/hackathon/server/utils/pdfProcessor.js)
Utility to render PDF pages as images using pdf-lib + sharp for the visual forensics pipeline.

---

### Component 3: Frontend — Underwriter Dashboard (`client/`)

#### [NEW] [index.html](file:///e:/_project/hackathon/client/index.html)
Root HTML with proper meta tags, Google Fonts (Inter), and app mount point.

#### [NEW] [src/main.js](file:///e:/_project/hackathon/client/src/main.js)
App entry point. Initializes the dashboard, sets up routing between upload view and analysis view.

#### [NEW] [src/styles/index.css](file:///e:/_project/hackathon/client/src/styles/index.css)
Design system with:
- Dark mode theme with deep navy/slate palette
- Glassmorphism card effects
- Gradient accents (cyan-to-violet for safe, red-to-orange for danger)
- Smooth micro-animations and transitions
- CSS custom properties for consistent theming
- Responsive grid layout

#### [NEW] [src/components/uploadZone.js](file:///e:/_project/hackathon/client/src/components/uploadZone.js)
Drag-and-drop file upload component with:
- Animated dropzone with scanning visual effect
- File type validation (PDF, images)
- Upload progress indicator with pulse animation
- Supported format badges

#### [NEW] [src/components/documentViewer.js](file:///e:/_project/hackathon/client/src/components/documentViewer.js)
Document preview component that:
- Renders uploaded PDF pages as images
- Overlays red bounding boxes on tampered regions (from visual forensics)
- Supports zoom and pan
- Toggle between original view, ELA heatmap, and annotated view

#### [NEW] [src/components/riskSummary.js](file:///e:/_project/hackathon/client/src/components/riskSummary.js)
Risk assessment panel showing:
- Overall risk score with animated gauge (0-100)
- Risk category badge (LOW/MEDIUM/HIGH/CRITICAL) with color coding
- Detailed breakdown per analysis layer
- Expandable finding cards with evidence

#### [NEW] [src/components/analysisTimeline.js](file:///e:/_project/hackathon/client/src/components/analysisTimeline.js)
Animated timeline showing the progress of each forensic layer:
- Layer 1: Visual Forensics → scanning animation
- Layer 2: Semantic Logic → text extraction animation
- Layer 3: Cross-Reference → database lookup animation
- Each step shows live status and findings count

#### [NEW] [src/components/findingsPanel.js](file:///e:/_project/hackathon/client/src/components/findingsPanel.js)
Detailed findings list with:
- Severity-coded cards (critical=red, warning=orange, info=blue)
- Finding category icons
- Evidence snippets and coordinates
- Filtering by layer and severity

#### [NEW] [src/components/header.js](file:///e:/_project/hackathon/client/src/components/header.js)
App header with TamperSense branding, shield logo, and navigation.

#### [NEW] [src/utils/api.js](file:///e:/_project/hackathon/client/src/utils/api.js)
API client for communicating with the backend analysis service.

#### [NEW] [src/utils/canvasRenderer.js](file:///e:/_project/hackathon/client/src/utils/canvasRenderer.js)
Canvas utility for rendering tamper annotations (red boxes, heatmap overlays) on document previews.

---

## Verification Plan

### Automated Tests
1. **Backend API**: Test the `/api/analyze` endpoint with sample PDF files
2. **Build Check**: `npm run build` in client directory succeeds
3. **Dev Server**: Both frontend and backend start without errors

### Manual Verification
1. **Upload Flow**: Drag & drop a PDF → see upload animation → analysis begins
2. **Tamper Detection**: Upload a known-forged document → see red boxes on tampered areas
3. **Risk Summary**: Verify the risk score, category, and explanation are generated
4. **Responsive Design**: Check dashboard on different viewport sizes
5. **Visual Polish**: Verify glassmorphism, animations, dark theme render correctly

### Browser Testing
- Navigate to `http://localhost:5173` and verify the full upload → analyze → results flow
- Take screenshots of the dashboard for the walkthrough
