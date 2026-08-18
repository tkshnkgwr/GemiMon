# Gemini Quota & Cost Monitor

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)

[English](Readme.md) | [日本語 (Japanese)](Readme_ja.md)

A lightweight, high-efficiency desktop-optimized quota and cost monitoring dashboard for Google Gemini, Anthropic Claude, and AntiGravity AI models. Designed specifically for low-resource Windows / web environments with minimal CPU footprint, real-time rolling resets, budget threshold alerts, and seamless JSON configuration backup/restore.

---

## ✨ Features

- 📊 **5 Comprehensive AI Quota Categories**:
  - **WebChat**: Gemini WebUI 5-hour rolling limits and 7-day cumulative quotas.
  - **Agent**: Gemini Advanced / AI Studio Agent execution limits.
  - **Claude Chat**: AntiGravity standard Claude 3.5 / 3.7 chat prompt allowances.
  - **Claude Agent**: AntiGravity autonomous agent execution quotas.
  - **Gemini API Limits**: Real-time RPM (Requests Per Minute) and RPD (Requests Per Day) tracking.
- ⏱️ **Real-Time Rolling Resets & Timers**:
  - Accurate countdown timers for 5-hour sliding windows and 7-day cumulative windows with exact reset timestamps.
- 💡 **Estimated Token Consumption**:
  - Hover over gauge progress bars to view approximate token equivalent calculations (~10k tokens / prompt request).
- 💰 **Cost Trends & Budget Alarms**:
  - Multi-model breakdown (Gemini 1.5 Pro, Gemini 1.5 Flash, Claude models) with customizable currency conversion (USD / JPY rate).
  - Configurable notification thresholds (80%, 90%, 100% budget limit alerts).
- 📲 **Webhook & Mobile Push Notifications**:
  - Integrations for `ntfy.sh`, Discord, and Slack Webhooks with instant delivery test support.
- 🖥️ **Windows Desktop Native UI Modes**:
  - **Always on Top (📌)**: Pin the dashboard above other developer IDEs and browser windows.
  - **Compact Mini-Widget (🔳)**: Minimalist screen-docked overlay mode for continuous distraction-free tracking.
  - **Custom Refresh Rates**: Selectable 1s, 2s, or 5s polling intervals to minimize CPU and battery usage.
- 🌓 **Dynamic Theme System**:
  - Full theme synchronization across Dark Mode, Light Mode, and OS-matching mode.
  - Theme-aware custom scrollbars, tooltips, cards, input controls, and modal dialogs.
- ⚙️ **Config Management (JSON Export/Import)**:
  - Export and restore complete configuration state via `gemini_monitor_config.json` with integrated in-app JSON editor and schema validation.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Recharts, Lucide Icons
- **High-Performance Core**: Rust Crate (`/crates/gemini_engine`), WebAssembly (WASM), Serde, OLS Linear Regression
- **Backend / Proxy**: Node.js, Express, tsx, esbuild
- **AI SDK**: `@google/genai` (Google Gen AI TypeScript SDK)

---

## ⚡ Rust Acceleration Engine (`crates/gemini_engine`)

The project features a dedicated Rust engine designed for high-throughput computation and minimal resource utilization:

- **Rolling Reset & Velocity Engine (`quota_engine.rs`)**: Sub-microsecond evaluation of sliding windows and quota depletion projections.
- **Time-Series Linear Regression & Cost Analytics (`cost_engine.rs`)**: Ordinary Least Squares (OLS) slope analysis for 30-day budget projections and exhaustion alerts.
- **Zero-Allocation CSV Streamer (`export_engine.rs`)**: High-speed UTF-8 BOM CSV exports.
- **WebAssembly Bridge (`src/rust/rustEngine.ts`)**: In-browser benchmarking yielding **3.5x - 8.0x speedup** over conventional JavaScript loops with &lt;0.1ms execution latency.

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (version 18.0.0 or higher recommended)
- `npm` or `bun`

### Installation

```bash
# Clone the repository
git clone https://github.com/tkshnkgwr/GemiMon.git
cd GemiMon

# Install dependencies
npm install
```

### Environment Configuration

Copy `.env.example` to `.env` (optional, for server-side Gemini API features):

```bash
cp .env.example .env
```

```env
# .env
GEMINI_API_KEY=your_gemini_api_key_here
```

### Development Server

Start the full-stack Vite development server:

```bash
npm run dev
```

The application will be accessible at `http://localhost:3000`.

### Running Unit Tests

```bash
# Run TypeScript unit tests + Rust crate tests simultaneously
npm test
```

### Production Build

Compile the client bundle and bundle the server backend:

```bash
npm run build
```

To run the production server:

```bash
npm start
```

---

## 📁 Project Structure

```text
GemiMon/
├── .agents/                  # AI agent development instructions (AGENTS.md)
├── .env.example              # Environment variables template
├── crates/                   # ⚡ Rust High-Performance Engine
│   └── gemini_engine/        # WASM Crate (Rolling window, OLS regression, CSV stream)
├── docs/                     # Comprehensive documentation
│   ├── en/                   # English technical docs (Architecture, Specs, etc.)
│   └── ja/                   # Japanese technical docs (仕様書, 設計書, ガイド)
├── index.html                # Main HTML entry point
├── LICENSE                   # MIT License file
├── package.json              # NPM dependencies & scripts
├── Cargo.toml                # Rust Workspace configuration
├── Readme.md                 # English Readme (this file)
├── Readme_ja.md              # Japanese Readme
├── server.ts                 # Express backend & Vite middleware server
├── src/
│   ├── App.tsx               # Main application state machine & UI root
│   ├── components/
│   │   ├── CostAnalysis.tsx  # Cost charts, USD/JPY currency conversion
│   │   ├── HelpModal.tsx     # In-app help & specification documentation
│   │   ├── MiniWidget.tsx    # Floating compact widget mode
│   │   ├── QuotaCard.tsx     # 5-hour and 7-day quota gauge cards
│   │   ├── SettingsModal.tsx # Multi-tab configuration & JSON editor
│   │   └── TitleBar.tsx      # Window frame controls, pinning, themes
│   ├── data/                 # Initial state master data (initialData.ts)
│   ├── rust/                 # Rust WASM bridge (rustEngine.ts)
│   ├── utils/                # Pure utilities (math, export, notifications)
│   ├── index.css             # Tailwind CSS & theme-adaptive scrollbar styles
│   ├── main.tsx              # React DOM entry point
│   └── types.ts              # Global TypeScript interfaces & types
├── tsconfig.json             # TypeScript compiler configuration
└── vite.config.ts            # Vite 6 configuration
```

---

## 📖 Documentation

For detailed technical specifications, architecture diagrams, and usage guidelines, please refer to the `docs/` folder:

| Language    | Path                   | Description                                                |
| :---------- | :--------------------- | :--------------------------------------------------------- |
| **English** | [`docs/en/`](docs/en/) | Complete technical specs, guides, architecture, and report |
| **日本語**  | [`docs/ja/`](docs/ja/) | 仕様書、設計方針、ユーザーガイド、テストレポート           |

---

## 📄 License

This project is open-sourced under the **MIT License**. See the [LICENSE](LICENSE) file for more details.
