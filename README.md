# Cart Optimizer

Compare checking out now against adding items to unlock fee waivers — and see which option actually costs less.

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-0D1B2A?logo=react&logoColor=61DAFB)](https://react.dev/)
[![Sarvam Document AI](https://img.shields.io/badge/Sarvam-Document%20AI-0F6B64)](https://docs.sarvam.ai/)
[![License: MIT](https://img.shields.io/badge/License-MIT-E6E4DE?labelColor=0D1B2A)](LICENSE)

## Overview

Quick-commerce, grocery, and food-delivery checkouts frequently prompt shoppers to add more items to unlock free delivery or avoid a surge charge. In practice, avoiding a fee does not mean saving money—buying ₹310 of extra items to waive a ₹30 surge fee on a ₹233 cart increases the final bill to ₹513, or ₹280 more overall.

Cart Optimizer helps shoppers evaluate these trade-offs before paying. Users upload a checkout screenshot (or enter values manually) to extract totals, fees, and fee-waiver thresholds via Sarvam Document AI. After confirming which subtotal an offer applies to and which fee it waives, a deterministic calculation engine compares checking out immediately against adding the minimum amount required to unlock the waiver.

Built for the Sarvam Year-End Hackathon 2026 (Save More Money track), Cart Optimizer makes real checkout spending clear without guessing missing rules or hiding arithmetic.

## Key Features

- **Cart screenshot upload:** Drag-and-drop or file picker for `PNG`, `JPG`, and `JPEG` images (up to 10 MB by default), with live preview, replace/remove controls, and in-memory server-side validation.
- **Sarvam Document AI extraction:** Server-side integration with the `/doc-ai/v1` Extract API to pull bill totals, fees, and offer thresholds from uploaded checkout screenshots.
- **Editable review & offer confirmation:** Modify any extracted value, inspect optional fields under **More details**, and explicitly confirm whether a detected threshold applies to the discounted or original subtotal and which fee it waives.
- **Manual entry & demo cart:** Enter cart details manually or load the built-in sample cart (`₹189` items, `₹14` handling, `₹30` surge, `₹233` total, `₹499` surge waiver threshold) without requiring an API key.
- **Fee & waiver analysis:** Missing fee fields default to `₹0` for calculation while preserving their original `null` extracted state; missing or `₹0` thresholds never create offers; overlapping waivers are deduplicated to avoid double counting.
- **Alternative spending comparison:** Deterministic JavaScript engine compares **Checkout now** against **Add items** and reports current total, alternative total, additional items required, fees waived, and net extra spend or savings.
- **Recommendation dashboard & session persistence:** Clear verdict panel, two-bar spending comparison chart, collapsible calculation breakdown, tab-scoped `sessionStorage` recovery across refreshes, and a full **Reset** action.

## How It Works

```mermaid
flowchart LR
    A[Upload Screenshot] --> B[Sarvam Document AI]
    B --> C[Review & Confirm]
    M[Manual / Demo Cart] --> C
    C --> D[Optimization Engine]
    D --> E[Recommendation & Chart]
```

1. **Provide cart data** by uploading a checkout screenshot, launching **Demo Cart**, or choosing **Manual** entry.
2. **Review totals and fees** and edit any value if needed. Unlisted fees are assumed to be `₹0`, and bill mismatches are flagged on calculation.
3. **Confirm detected offers** by selecting whether each threshold applies to the **Discounted** or **Original** subtotal and checking the waived fee box.
4. **Compare outcomes** to see the lower-cost option (**Checkout now** or **Add items**), a two-bar spending chart, and an expandable calculation summary.

## Sarvam AI Integration

Screenshot extraction runs exclusively on the Express backend using the documented **Sarvam Document AI Extract** workflow (`https://api.sarvam.ai`) authenticated with the server-side `api-subscription-key` header:

1. **Upload:** Requests a presigned upload slot via `POST /doc-ai/v1/job/upload` and uploads the in-memory screenshot bytes via `PUT` (without forwarding the API key). An alternative `direct` multipart mode is also supported via `SARVAM_UPLOAD_MODE=direct`.
2. **Extract:** Submits an asynchronous job to `POST /doc-ai/v1/job/extract` using the configured `SARVAM_CONFIG_ID` and `output_format=json`.
3. **Poll & retrieve:** Polls `GET /doc-ai/v1/job/{job_id}/status` with bounded attempts and timeouts until a terminal state, then fetches extracted values and annotations from `GET /doc-ai/v1/job/{job_id}/results`.
4. **Map & preserve nulls:** A field mapper translates returned keys across common naming variations (snake_case, camelCase, nested objects, and label variants) into 11 canonical cart fields (`originalItemsTotal`, `discountedItemsTotal`, `grandTotal`, `deliveryCharge`, `handlingCharge`, `surgeCharge`, `otherFees`, `offerConditions`, `surgeWaiverThreshold`, `freeDeliveryThreshold`, and `advertisedSavings`). Missing or unparseable values stay `null` instead of being guessed, and API failures never fall back to demo data.
5. **User review:** Extracted values populate an editable form so users can verify or correct amounts and confirm offer conditions before calculating.

Screenshots are processed in memory via `multer` and are not written to disk on the server. Upstream error messages redact `SARVAM_API_KEY` before reaching the client.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Recharts 2, Lucide React |
| **Backend** | Node.js (ESM, `>=20`), Express 4, Multer 2 (memory storage), CORS, dotenv |
| **AI Integration** | Sarvam Document AI Extract API (`/doc-ai/v1`) |
| **Development & Testing** | Node.js built-in test runner (`node:test`), `node:assert/strict`, Vite dev proxy, PostCSS, Autoprefixer |

## Screenshots and Demo

- **Demo Video:** [Watch the Cart Optimizer walkthrough]([https://drive.google.com/file/d/1h-VIbAzzN0wbZVhbP4Tn92JhGQcVR4N5/view?usp=sharing](https://drive.google.com/file/d/1laXOSNiQtFQ6o645qGjGp__7wIu8597j/view?usp=sharing))

No static screenshot images are currently checked into the repository.

## Getting Started

### Prerequisites

- **Node.js 20+** and **npm 10+**
- A **Sarvam AI API key** and saved **Document AI Extract configuration ID** *(optional for Demo Cart and Manual entry; required for live screenshot extraction)*

### 1. Clone the repository

```bash
git clone https://github.com/hemalishatagore715/CartOptimizer.git
cd CartOptimizer
```

### 2. Install dependencies

```bash
npm run install:all
```

### 3. Configure environment variables

Copy `server/.env.example` to `server/.env`:

```powershell
# Windows (PowerShell)
Copy-Item server\.env.example server\.env
```

```bash
# macOS / Linux
cp server/.env.example server\.env
```

Update `server/.env` with your credentials (keep this file local; it is ignored by Git):

```env
SARVAM_API_KEY=your_sarvam_api_subscription_key_here
SARVAM_CONFIG_ID=your_sarvam_config_id_here
SARVAM_BASE_URL=https://api.sarvam.ai
SARVAM_UPLOAD_MODE=presigned
SARVAM_REQUEST_TIMEOUT_MS=20000
SARVAM_POLL_INTERVAL_MS=2000
SARVAM_MAX_POLL_ATTEMPTS=30
SARVAM_TOTAL_TIMEOUT_MS=90000
PORT=3001
CORS_ORIGIN=http://localhost:5173
MAX_UPLOAD_MB=10
```

> **Security note:** Never place `SARVAM_API_KEY` in `client/` or commit `server/.env`. Demo Cart and Manual entry work without setting a live key.

### 4. Start the backend

```bash
npm run dev:server
```

Runs the Express API on `http://localhost:3001`. Health check: `GET http://localhost:3001/api/health`.

### 5. Start the frontend

In a second terminal:

```bash
npm run dev:client
```

Opens the app at `http://localhost:5173` (proxying `/api` requests to port `3001`).

## Testing

Run the backend unit and API test suite:

```bash
npm test
```

- **Verified result:** `29/29` tests passing across optimization engine rules, field mapping, Sarvam client workflow (with mocked upstream responses), and Express routes.
- **Production build (`npm run build`):** Verified passing via Vite (`client/dist/`).

## Project Structure

```text
CartOptimizer/
├── client/          # React + Vite + Tailwind frontend (components, API client, utilities)
├── server/          # Express API, Sarvam Document AI client, optimization engine, and tests
├── package.json     # Root scripts for installing, running, building, and testing
├── .gitignore       # Excludes node_modules, local .env files, build outputs, and keys
├── LICENSE          # MIT License
└── README.md
```

## License

This project is licensed under the [MIT License](LICENSE).
