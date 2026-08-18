# アーキテクチャ設計書 (Architecture Overview)

## 1. 概要
本アプリケーション（**GemiMon: Gemini Quota & Cost Monitor**）は、Google Gemini (WebChat, Agent, API Limits) および Claude (Claude Chat, Claude Agent) の利用枠（クォータ）およびAPI消費料金をリアルタイムで追跡・監視するWindows・Webデスクトップ最適化モニターです。

低リソース環境（スペックの限られたWindows PC）に最適化されており、計算負荷の高い時系列解析やCSV生成は **Rust WebAssembly (`crates/gemini_engine`)** にオフロードするハイブリッド構成を採用しています。

---

## 2. システム構成 (System Architecture)

```mermaid
graph TD
    subgraph Client["フロントエンド (React 19 + TypeScript)"]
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

    subgraph RustCore["高速演算コア (crates/gemini_engine)"]
        App -->|"WASM Bridge (rustEngine.ts)"| RustEngine["gemini_engine (WASM)"]
        RustEngine --> QuotaEngine["quota_engine.rs (5h/1w Rolling Window)"]
        RustEngine --> CostEngine["cost_engine.rs (OLS Linear Regression)"]
        RustEngine --> ExportEngine["export_engine.rs (Zero-Alloc CSV Stream)"]
    end

    subgraph Server["バックエンド (Node.js + Express)"]
        App -->|"REST API / Proxy"| ServerTs["server.ts"]
        ServerTs --> GeminiAPI["Google Gen AI SDK (@google/genai)"]
        ServerTs --> WebhookAPI["Mobile Push (ntfy.sh / Discord / Slack)"]
    end
```

---

## 3. レイヤー構造 (Layer Structure)

| レイヤー                   | 主要技術 / ディレクトリ                 | 役割・責務                                                                     |
| :------------------------- | :-------------------------------------- | :----------------------------------------------------------------------------- |
| **プレゼンテーション層**   | React 19, Tailwind CSS 4 (`src/`)       | クォータ残量・バーンレート・コスト推移の可視化、常時最前面・ミニモードUI        |
| **高速演算コア層 (WASM)**  | Rust, WebAssembly (`crates/gemini_engine/`) | 5時間/1週間スライディング枠算出、最小二乗法による料金着地予測、CSVストリーム生成 |
| **バックエンド / プロキシ**| Node.js, Express, tsx (`server.ts`)     | Gemini API連携、モバイルWebhook通知リレー、静的アセット配信                     |
| **データ永続化層**         | Browser `localStorage` / JSON           | オフライン完全対応のクライアントローカル保存、設定インポート/エクスポート       |

---

## 4. 設計原則 & パフォーマンス最適化
- **ゼロオーバーヘッド演算**: 高頻度なローリング枠計算を WebAssembly (Rust) で実行し、UI描画のサブミリ秒レスポンスを実現。
- **可変更新周期**: 1秒・2秒・5秒から選択可能（低スペック環境では5秒設定によりCPU負荷を極小化）。
- **完全ローカル自律**: APIキーやクォータ情報はすべてクライアント側で暗号化・管理され、外部への不要な送信を行わない。

