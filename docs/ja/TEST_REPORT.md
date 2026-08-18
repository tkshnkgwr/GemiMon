# テストレポート (Test Report)

**実施日**: 2026年8月18日  
**環境**: Windows 11 / Node.js 22 / Rust 1.80+ / Chrome 128

---

## テスト結果サマリー

| テスト項目                     | 検証内容・実行コマンド                     | 合格件数 / 結果 | 備考                                              |
| :----------------------------- | :----------------------------------------- | :-------------: | :------------------------------------------------ |
| **1. TypeScript 型検証**       | `npm run lint` (`tsc --noEmit`)            | **合格 (PASS)** | 型エラー・構文エラー 0 件                         |
| **2. TypeScript 単体テスト**   | `npm run test:ts` (quotaCalculator)       | **11 / 11 件**  | 使用率計算・トークン推計・為替換算・アラート判定  |
| **3. Rust ユニットテスト**     | `cargo test --lib`                         | **14 / 14 件**  | 5h/1w枠計算・OLS線形回帰・CSV出力・WASMコア       |
| **4. Rust ドキュメントテスト** | `cargo test --doc`                         | **3 / 3 件**    | Doc-test 例示コードの整合性保証                   |
| **5. Rust コード整形検証**     | `cargo fmt --check`                        | **合格 (PASS)** | コードスタイル差分 0 件                           |
| **6. Clippy 静的品質解析**     | `cargo clippy --all-targets -- -D warnings`| **合格 (PASS)** | 未使用変数・警告 0 件                             |
| **7. 本番バンドル検証**        | `npm run build` (Vite + esbuild)           | **合格 (PASS)** | `dist/` 配下に SPA および `server.cjs` 生成完了   |

