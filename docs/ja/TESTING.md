# テスト計画・手順書 (Testing Strategy)

## 1. テスト方針
本プロジェクトは以下の3階層で品質を保証します:
1. **静的型チェック & 構文検証**: TypeScript コンパイラ (`tsc --noEmit`)、Rust コンパイラ (`cargo check`)、Clippy 静的解析 (`cargo clippy`)。
2. **単体テスト (Unit Tests)**: 
   - **TypeScript**: ユーティリティ計算関数（パーセンテージ、トークン推計、通貨換算、アラートレベル判定）の単体検証 (計11件)。
   - **Rust (crates/gemini_engine)**: ローリング枠計算、OLS線形回帰、ゼロアロケーションCSV出力、WASMインターフェース検証 (計17件)。
3. **総合ビルド検証**: Vite SPA + Express サーバーのバンドル生成検証 (`npm run build`)。

---

## 2. テストの実行方法

```bash
# 1. 一括単体テストの実行 (TypeScript + Rust)
npm test

# 2. TypeScript 型検証
npm run lint

# 3. Rust ユニットテスト & ドキュメントテスト個別実行
cargo test

# 4. Rust コード整形 & 静的解析
cargo fmt --check
cargo clippy --all-targets -- -D warnings
```

---

## 3. 品質ゲート（5大事前強制検証）

| 検証項目                       | コマンド                                   | 目的                                                |
| :----------------------------- | :----------------------------------------- | :-------------------------------------------------- |
| **1. コード整形検証**          | `cargo fmt --check`                        | Rust コードスタイルの厳格な統一                     |
| **2. コンパイル・型検証**      | `cargo check`                              | Rust の型安全性と依存関係の整合性確認               |
| **3. Clippy 静的解析**         | `cargo clippy --all-targets -- -D warnings`| 警告・バグ候補の完全排除                           |
| **4. Rust ユニットテスト**     | `cargo test`                               | 演算コア・ローリング枠・回帰モデルの挙動保証 (17件) |
| **5. TypeScript 型検証**       | `npm run lint`                             | フロントエンドおよびサーバーの型整合性保証          |

