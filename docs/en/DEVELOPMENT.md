# Development Guide
 
## 1. Prerequisites
- **Node.js**: v20 / v22+ LTS
- **Package Manager**: `npm` or `bun`
- **Rust Toolchain**: 1.80+ (stable, rustfmt, clippy)
- **Build Tool**: Vite 6 + TypeScript 5.8 + Tailwind CSS 4

---

## 2. Setup & Common Commands

```bash
# 1. Install dependencies
npm install

# 2. Start development server (UI + API Proxy)
npm run dev

# 3. Run all unit tests (TypeScript 11 tests + Rust 17 tests)
npm test

# 4. TypeScript lint & type check
npm run lint

# 5. Rust format check & Clippy linting
cargo fmt --check
cargo clippy --all-targets -- -D warnings

# 6. Build production bundle
npm run build

# 7. Start production server preview
npm start
```

---

## 3. Directory Layout

```text
GemiMon/
├── .agents/            # AI agent instructions (AGENTS.md)
├── crates/             # ⚡ Rust High-Performance Core (crates/gemini_engine/)
│   └── gemini_engine/
│       ├── Cargo.toml
│       └── src/        # quota_engine, cost_engine, export_engine, lib.rs
├── docs/               # 📚 Project Documentation (ja / en)
├── src/                # 🎨 Frontend (React 19 + TypeScript)
│   ├── components/     # UI Components (QuotaCard, CostAnalysis, etc.)
│   ├── data/           # Initial Master Data (initialData.ts)
│   ├── rust/           # Rust WebAssembly Bridge (rustEngine.ts)
│   ├── types.ts        # TypeScript Type Definitions
│   └── utils/          # Pure Utilities (export, notifications, math)
├── Cargo.toml          # Rust Workspace Configuration
├── package.json        # Node Package Configuration
├── server.ts           # 🚀 Express API Relay Server
└── vite.config.ts      # Vite 6 Configuration
```
