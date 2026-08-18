# 開発ガイド (Development Guide)

## 1. 動作環境 & 必要環境
- **Node.js**: v20 / v22 以上の LTS 環境
- **Package Manager**: `npm` / `bun`
- **Rust Toolchain**: 1.80+ (stable, rustfmt, clippy)
- **Build Tool**: Vite 6 + TypeScript 5.8 + Tailwind CSS 4

---

## 2. セットアップ & コマンド一覧

```bash
# 1. 依存関係のインストール
npm install

# 2. 開発サーバー起動 (UI + API Proxy)
npm run dev

# 3. 単体テスト実行 (TypeScript 11件 + Rust 17件)
npm test

# 4. TypeScript 型検証
npm run lint

# 5. Rust コード整形 & 静的解析
cargo fmt --check
cargo clippy --all-targets -- -D warnings

# 6. アプリケーション本番ビルド
npm run build

# 7. 本番サーバープレビュー起動
npm start
```

---

## 3. ディレクトリ構成

```text
GemiMon/
├── .agents/            # AIエージェント開発指示書 (AGENTS.md)
├── crates/             # ⚡ Rust 高速演算コア (crates/gemini_engine/)
│   └── gemini_engine/
│       ├── Cargo.toml
│       └── src/        # quota_engine, cost_engine, export_engine, lib.rs
├── docs/               # 📚 プロジェクトドキュメント (ja / en)
├── src/                # 🎨 フロントエンド (React 19 + TypeScript)
│   ├── components/     # UIコンポーネント (QuotaCard, CostAnalysis等)
│   ├── data/           # 初期設定・マスターデータ (initialData.ts)
│   ├── rust/           # Rust WebAssembly ブリッジ層 (rustEngine.ts)
│   ├── types.ts        # 全体型定義 (TypeScript Interfaces)
│   └── utils/          # ユーティリティ (エクスポート, 通知, 計算)
├── Cargo.toml          # Rust Workspace 設定
├── package.json        # Node パッケージ設定
├── server.ts           # 🚀 Express APIリレーサーバー
└── vite.config.ts      # Vite 6 設定
```

