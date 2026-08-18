# Rust / Tauri / egui 移植ガイド (Tauri & Rust Migration Guide)

本ドキュメントは、将来的にWebプロトタイプから Windows ネイティブデスクトップアプリ（Rust + Tauri / egui）へ移植する際の手順と設計ガイドラインです。

## 1. なぜ Rust / egui / Tauri なのか？
- **超軽量**: メモリ消費量約 20MB〜30MB、実行ファイルサイズ数MB。
- **低CPU負荷**: 描画が必要なタイミングのみ再描画を実行（egui の Reactive 描画）。
- **Windows API 完全親和性**: 常時最前面 (`Always on Top`) やタスクバー格納、ウィンドウ透過の確実なネイティブ制御。

## 2. データ構造の Rust 移植例 (RustDoc 形式)

```rust
/// 各モデルのクォータ情報を管理する構造体
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuotaItem {
    pub id: String,
    pub name: String,
    pub used: u32,
    pub limit: u32,
    pub reset_time: String,
    pub unit: String,
}

/// アプリケーション全体の構成データ
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub window: WindowConfig,
    pub quotas: Vec<QuotaItem>,
    pub jpy_rate: f64,
}
```

## 3. Tauri 設定 (`tauri.conf.json`) のウィンドウ設定
```json
{
  "tauri": {
    "windows": [
      {
        "title": "Gemini Quota Monitor",
        "width": 1280,
        "height": 800,
        "resizable": true,
        "alwaysOnTop": true,
        "decorations": false,
        "transparent": false
      }
    ]
  }
}
```
