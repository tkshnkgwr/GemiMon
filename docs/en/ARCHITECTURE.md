# Architecture Overview
 
## 1. Overview
**GemiMon (Gemini Quota & Cost Monitor)** is a Windows-native styled desktop dashboard designed for real-time monitoring and tracking of Google Gemini (WebChat, Agent, API Limits) and Claude (Claude Chat, Claude Agent) quotas, token burn rates, and API expenditures.

The system adopts a hybrid architecture offloading heavy analytical computations and streaming CSV generation to a high-performance **Rust WebAssembly engine (`crates/gemini_engine`)**.

---

## 2. System Architecture

```mermaid
graph TD
    subgraph Client["Frontend (React 19 + TypeScript)"]
        App["App.tsx"] --> TitleBar["TitleBar"]
        App --> QuotaGrid["Dashboard Grid"]
        App --> Analytics["CostAnalysis"]
        App --> Settings["SettingsModal"]
        App --> Notifications["NotificationDrawer"]
        App --> MiniWidget["MiniWidget"]

        QuotaGrid --> Card1["QuotaCard: WebChat (5h / 1w)"]
        QuotaGrid --> Card2["QuotaCard: Agent (5h / 1w)"]
        QuotaGrid --> Card3["QuotaCard: Claude Chat (5h / 1w)"]
        QuotaGrid --> Card4["QuotaCard: Claude Agent (5h / 1w)"]
        QuotaGrid --> Card5["QuotaCard: API Limits (RPM / RPD)"]

        App --> LocalStorage[("LocalStorage (Client State)")]
        App --> AudioSynth["Web Audio API (Synthesizer)"]
    end

    subgraph RustCore["High-Performance Core (crates/gemini_engine)"]
        App -->|"WASM Bridge (rustEngine.ts)"| RustEngine["gemini_engine (WASM)"]
        RustEngine --> QuotaEngine["quota_engine.rs (5h/1w Rolling Window)"]
        RustEngine --> CostEngine["cost_engine.rs (OLS Linear Regression)"]
        RustEngine --> ExportEngine["export_engine.rs (Zero-Alloc CSV Stream)"]
    end

    subgraph Server["Backend (Node.js + Express)"]
        App -->|"REST API / Proxy"| ServerTs["server.ts"]
        ServerTs --> GeminiAPI["Google Gen AI SDK (@google/genai)"]
        ServerTs --> WebhookAPI["Mobile Push (ntfy.sh / Discord / Slack)"]
    end
```

---

## 3. Layer Structure

| Layer                     | Key Technologies / Directory            | Responsibilities                                                                             |
| :------------------------ | :-------------------------------------- | :------------------------------------------------------------------------------------------- |
| **Presentation Layer**    | React 19, Tailwind CSS 4 (`src/`)       | Real-time gauge rendering, rolling window visualizer, Always-on-Top & Mini mode UI           |
| **High-Performance Core** | Rust, WebAssembly (`crates/gemini_engine/`) | 5h/1w sliding window calculation, OLS linear regression forecast, streaming CSV export       |
| **Backend / Proxy**       | Node.js, Express, tsx (`server.ts`)     | Gemini API communication, mobile webhook notification relay, static bundle serving           |
| **Storage Layer**         | Browser `localStorage` / JSON           | Offline-ready persistent client state, one-click configuration backup and restoration         |

## 4. Rust / Tauri Migration Strategy
- State management encapsulated in pure functions and structures.
- Timer-driven rendering cycles (1s–5s) for minimal CPU utilization.
- Data model compatible with `config.json` across web and Rust implementations.
