# リリースプロセス手順書 (Release Process)

## 1. バージョン命名規則
セマンティック バージョニング (`MAJOR.MINOR.PATCH`) に準拠します。
- **MAJOR**: 互換性のない大きなアーキテクチャ変更（例: Tauri/Rust版リリース）。
- **MINOR**: 機能追加・UI改善（例: テーマ切り替え対応、3列レイアウト最適化）。
- **PATCH**: 不具合修正およびバグフィックス。

## 2. リリース手順
1. `package.json` 内の `"version"` を更新。
2. `docs/ja/CHANGELOG.md` および `docs/en/CHANGELOG.md` を更新。
3. `npm run compile` で型チェックおよびビルド成功を確認。
4. Tagを打ってビルド成果物を作成。
