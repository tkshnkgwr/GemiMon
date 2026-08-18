# AI Agent Development Guidelines for GemiMon (AGENTS.md)

本プロジェクト（GemiMon: Gemini Quota & Cost Monitor）における大賢者（AI秘書）の開発指示書です。
最優先ルール（コミット禁止・テーブル整列・呼称等）は [RULES.md](../RULES.md) および [GEMINI.md](../GEMINI.md) を参照してください。

## 🏗️ プロジェクト概要と技術スタック

| レイヤー           | 主要技術 / ディレクトリ                                 | 役割                                                |
| :----------------- | :------------------------------------------------------ | :-------------------------------------------------- |
| **フロントエンド** | React 19, TypeScript, Vite, Tailwind CSS 4 (`src/`)     | ダッシュボードUI、クォータ監視、グラフ表示          |
| **高速演算コア**   | Rust, WebAssembly (`crates/gemini_engine/`)             | 5時間/1週間ローリング枠計算、OLS線形回帰、CSVストリーム |
| **バックエンド**   | Node.js, Express, tsx (`server.ts`)                     | APIリレー・プロキシ、静的配信                      |
| **AI SDK**         | `@google/genai`                                         | Gemini API連携                                      |

## 🎯 開発・品質ルール

- **技術解説への配慮**:
  - ボスの他言語経験を尊重し、Rust/React/TypeScript 固有概念（所有権、ライフタイム、Reactフック、WASMブリッジ等）は一般的なプログラミング概念に置き換えて分かりやすく補足解説を添えること。
- **事前検証とドキュメント同期**:
  - 開発およびドキュメント更新の際は、コミット前の段階で以下の **「5大事前強制検証」を必ずローカルで全自動実行** し、1件の警告・エラーも残さないこと：
    1. `cargo fmt --check` （コード整形検証）
    2. `cargo check` （コンパイル・型検証）
    3. `cargo clippy --all-targets -- -D warnings` （Clippy 厳格品質検証）
    4. `cargo test` （Rust ユニットテスト検証）
    5. `npm run lint` （TypeScript 型検証）
- **コード規模とリファクタリング**:
  - 単一ソース (`*.ts`, `*.tsx`, `*.rs`) が 1,000 行を超えた場合はモジュール分割リファクタリングを積極的に提案・推進すること。
- **ドキュメント作図**:
  - アーキテクチャやデータフローを解説する際は、Mermaid 記法を用いて直感的に把握できる図を作成すること。
