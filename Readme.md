# TamperSense

TamperSense is a multi-layered AI forensic engine designed to analyze uploaded legal documents and detect forgery, tampering, or inconsistencies. The project consists of a Vite + Vanilla JS frontend and a Node.js + Express backend.

## What was built

1. **Backend API (`server/`)**: An Express server that processes uploaded documents through three forensic layers:
   - **Layer 1: Visual Forensics**: Evaluates document metadata (e.g., mismatched creation/modification dates), PDF structures (e.g., inconsistent page sizes), and performs Error Level Analysis (ELA) for images.
   - **Layer 2: Semantic Logic**: Extracts text (via OCR or raw parsing) and runs logic checks such as date consistency (e.g., future dates in old documents), mathematical verification, and contradictory terms.
   - **Layer 3: Cross-Reference**: Extracts entities (PAN, Aadhaar, auditor IDs, CIN, property registrations) and cross-checks them against a simulated mock database.
   - **Risk Engine**: Aggregates the findings, assigns a severity-weighted risk score (0-100), categorizes the risk, and generates a human-readable summary.

2. **Frontend Dashboard (`client/`)**: A Single Page Application built with Vite and vanilla JS. It features a premium dark glassmorphism design.
   - **Upload Zone**: A drag-and-drop area for uploading documents with scanning animations.
   - **Risk Summary**: An animated SVG gauge displaying the risk score and layer breakdown bars.
   - **Document Viewer**: Previews the document and provides tabs for original, ELA heatmap, and annotated views (highlighting tampered regions).
   - **Findings Panel**: Lists detailed findings with severity-coded cards and interactive layer/severity filters.

3. **Documentation**:
   - `e:\_project\hackathon\ARCHITECTURE.txt`: Explains the system architecture and layers.
   - `e:\_project\hackathon\FILE_STRUCTURE.txt`: Describes the project's file organization.
   - `e:\_project\hackathon\server\create-test-doc.js`: A script to generate a test PDF (`test-forged-document.pdf`) filled with multiple suspicious characteristics to demonstrate the engine's capabilities.

## How to run and test

The servers are currently running on your machine:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3001

To test the application:
1. Open http://localhost:5173 in your browser.
2. You can drag and drop any PDF or image to see the analysis.
3. For a full demonstration, use the generated test document located at `e:\_project\hackathon\server\test-forged-document.pdf`. This file is designed to trigger numerous critical warnings across all three forensic layers.
4. If the servers are ever stopped, you can start them both from the root directory (`e:\_project\hackathon`) using:
   ```bash
   npm run dev
   ```

## Screenshots

### 1. Dashboard Layout & Risk Gauge
The dashboard features an animated risk gauge and a comprehensive breakdown of the forensic analysis.
![Risk Summary and Gauges](file:///C:/Users/SHUBHAMKUMAR/.gemini/antigravity/brain/24fbee88-4310-49fd-a84e-11a78d272ae8/dashboard_critical_results_1781423564381.png)

### 2. Findings Panel (Visual & Semantic)
The findings panel categorizes issues by severity and layer, explaining exactly why the document failed the checks.
![Visual and Semantic Findings](file:///C:/Users/SHUBHAMKUMAR/.gemini/antigravity/brain/24fbee88-4310-49fd-a84e-11a78d272ae8/detailed_findings_part_1_1781423753253.png)

### 3. Cross-Reference Database Checks
The system successfully cross-references extracted entities (like PAN, Aadhaar, auditor IDs) against the mock database, flagging fraudulent or suspended credentials.
![Cross-Reference Findings](file:///C:/Users/SHUBHAMKUMAR/.gemini/antigravity/brain/24fbee88-4310-49fd-a84e-11a78d272ae8/cross_ref_findings_1781424379767.png)
