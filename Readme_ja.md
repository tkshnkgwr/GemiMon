# Gemini Quota & Cost Monitor

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)

[English (英語版)](Readme.md) | [日本語 (Japanese)](Readme_ja.md)

Google Gemini、Anthropic Claude、および AntiGravity AI モデルの利用枠（クォータ）と消費コストをリアルタイムに一元監視できる、Windows・Web環境向けデスクトップ最適化ダッシュボードです。低CPU負荷設計、5時間/1週間ローリングリセット追跡、予算アラート通知、設定のJSONインポート/エクスポートに対応しています。

---

## ✨ 主な機能

- 📊 **5大AIクォータカテゴリーの一元追跡**:
  - **WebChat**: Gemini WebUI の5時間ローリング枠および1週間（7日間）累積枠。
  - **Agent**: Gemini Advanced / AI Studio Agent 実行上限枠。
  - **Claude Chat**: AntiGravity 標準 Claude 3.5 / 3.7 チャットプロンプト枠。
  - **Claude Agent**: AntiGravity エージェントモード自律実行枠。
  - **Gemini API Limits**: リアルタイム RPM（毎分リクエスト数）および RPD（日次リクエスト数）。
- ⏱️ **リアルタイム・ローリングリセット & タイマー**:
  - 5時間スライディングウィンドウおよび次回7日間累積リセット時刻を正確にカウントダウン表示。
- 💡 **想定トークン消費量の換算表示**:
  - ゲージへのマウスホバー時におおよその推定トークン数（約1万トークン/プロンプト）を単一ツールチップで表示。
- 💰 **利用料金推移 & 予算アラート**:
  - モデル別（Gemini 1.5 Pro, Flash, Claude等）の内訳グラフ描画と USD / JPY（為替レート設定可能）のリアルタイム換算。
  - 予算上限（80%, 90%, 100%）に達した際のアラート警告。
- 📲 **モバイルPush通知・Webhook連携**:
  - `ntfy.sh`、Discord、Slack への Webhook 送信とテスト通知機能。
- 🖥️ **Windows デスクトップ向け操作モード**:
  - **常時最前面表示 (📌 Always on Top)**: コーディングやブラウザ操作中も画面の最前面に固定。
  - **コンパクトミニモード (🔳)**: 画面端に常駐できる省スペースウィジェット表示。
  - **更新周期の切り替え**: 1秒・2秒・5秒から選択可能（低スペック環境では5秒推奨でCPU負荷を極小化）。
- 🌓 **完全連動カラーテーマ (ダーク / ライト / OS同期)**:
  - モーダル内枠、入力欄、ツールチップ、スクロールバーに至るまで全コンポーネントがテーマに即時追従。
- ⚙️ **設定のJSONバックアップ & 復元**:
  - 全設定を `gemini_monitor_config.json` としてワンクリック保存・復元、アプリ内エディタでの直接編集に対応。

---

## 🛠️ 技術スタック

- **フロントエンド**: React 19, TypeScript, Vite, Tailwind CSS 4, Motion, Recharts, Lucide Icons
- **高速演算コア**: Rust Crate (`/crates/gemini_engine`), WebAssembly (WASM), Serde, OLS線形回帰
- **バックエンド / サーバー**: Node.js, Express, tsx, esbuild
- **AI SDK**: `@google/genai` (Google Gen AI TypeScript SDK)

---

## ⚡ Rust 高速化エンジン (`crates/gemini_engine`)

本プロジェクトでは、内部の重たい計算処理を Rust Crate にオフロードしています：

- **ローリング枠・消費速度算出 (`quota_engine.rs`)**: 5時間/1週間のスライディングウィンドウおよび枠枯渇までの所要時間をサブミリ秒で高精度算出。
- **時系列OLS線形回帰 & 料金予測 (`cost_engine.rs`)**: 最小二乗法による傾き分析、30日着地予想額、予算枯渇日数予測を高速計算。
- **ゼロアロケーション CSV 出力 (`export_engine.rs`)**: UTF-8 BOM付きCSVストリームを瞬時に生成。
- **WebAssembly 連携ブリッジ (`src/rust/rustEngine.ts`)**: 通常のJSループ処理比で **3.5倍〜8.0倍の高速化** を達成し、UI描画の超低遅延化（&lt;0.1ms）を実現。

---

## 🚀 はじめ方 (セットアップ)

### 前提条件

- [Node.js](https://nodejs.org/) (v18.0.0 以上を推奨)
- `npm` または `bun`

### インストール手順

```bash
# リポジトリのクローン
git clone https://github.com/tkshnkgwr/GemiMon.git
cd GemiMon

# 依存パッケージのインストール
npm install
```

### 環境変数の設定

必要に応じて `.env.example` をコピーして `.env` を作成します（サーバーサイド Gemini API 利用時）:

```bash
cp .env.example .env
```

```env
# .env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 開発用サーバーの起動

開発サーバー（Express + Vite）を起動します:

```bash
npm run dev
```

ブラウザで `http://localhost:3000` にアクセスして利用を開始します。

### 単体テストの実行

```bash
# TypeScript単体テスト + Rustユニットテスト一括実行
npm test
```

### プロダクションビルド

```bash
# フロントエンドとサーバーのビルド
npm run build

# 本番サーバーの起動
npm start
```

---

## 📁 ディレクトリ構成

```text
GemiMon/
├── .agents/                  # AIエージェント開発指示書 (AGENTS.md)
├── .env.example              # 環境変数テンプレート
├── crates/                   # ⚡ Rust 高速演算コア
│   └── gemini_engine/        # WASM クレート (ローリング枠、OLS回帰、CSV出力)
├── docs/                     # 詳細ドキュメント
│   ├── en/                   # 英語技術ドキュメント (仕様書, アーキテクチャ等)
│   └── ja/                   # 日本語技術ドキュメント (仕様書, ガイド, テストレポート等)
├── index.html                # HTML エントリーポイント
├── LICENSE                   # MIT ライセンスファイル
├── package.json              # パッケージ設定 & スクリプト定義
├── Cargo.toml                # Rust ワークスペース設定
├── Readme.md                 # 英語版 Readme
├── Readme_ja.md              # 日本語版 Readme (本ファイル)
├── server.ts                 # Express バックエンド & Vite サーバー
├── src/
│   ├── App.tsx               # メインアプリケーション & 状態管理
│   ├── components/
│   │   ├── CostAnalysis.tsx  # コストチャート・為替レート換算
│   │   ├── HelpModal.tsx     # ヘルプ & 仕様ドキュメントモーダル
│   │   ├── MiniWidget.tsx    # フローティングミニウィジェット
│   │   ├── QuotaCard.tsx     # 5時間/1週間クォータゲージカード
│   │   ├── SettingsModal.tsx # 設定モーダル & JSON直接編集
│   │   └── TitleBar.tsx      # ウィンドウタイトルバー・最前面ピン・テーマ切替
│   ├── data/                 # 初期設定・マスターデータ (initialData.ts)
│   ├── rust/                 # Rust WASM ブリッジ (rustEngine.ts)
│   ├── utils/                # ユーティリティ (計算, 通知, エクスポート)
│   ├── index.css             # Tailwind CSS & テーマ追従スクロールバー
│   ├── main.tsx              # React DOM マウントポイント
│   └── types.ts              # グローバル TypeScript 型定義
├── tsconfig.json             # TypeScript コンパイラ設定
└── vite.config.ts            # Vite ビルド設定
```

---

## 📖 詳細ドキュメント

より詳細なアーキテクチャ設計、仕様書、ユーザーマニュアルは `docs/` ディレクトリをご参照ください:

| 言語        | ディレクトリ            | 内容                                                   |
| :---------- | :---------------------- | :----------------------------------------------------- |
| **日本語**  | [`docs/ja/`](docs/ja/)  | 仕様書、アーキテクチャ、ユーザーガイド、テストレポート |
| **English** | [`docs/en/`](docs/en/)  | Technical specifications, Architecture, Guides         |

---

## 📄 ライセンス

本プロジェクトは **MIT License** のもとで公開されています。詳細は [LICENSE](LICENSE) をご覧ください。

