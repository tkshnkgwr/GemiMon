# Tauri & Rust Migration Guide

This guide details the procedure for porting the Web prototype to a native Windows executable using Rust with Tauri or egui.

## 1. Why Rust / egui / Tauri?
- **Ultra Lightweight**: Memory footprint ~20–30MB; binary size under 10MB.
- **Low CPU Usage**: Reactive rendering mode draws frames only on state changes.
- **Native Windows Control**: Reliable OS-level API integration for Always on Top, system tray, and chromeless window borders.

## 2. Rust Data Structure Porting Example (RustDoc)

```rust
/// Structure managing individual model quota metrics
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuotaItem {
    pub id: String,
    pub name: String,
    pub used: u32,
    pub limit: u32,
    pub reset_time: String,
    pub unit: String,
}

/// Global application configuration
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub window: WindowConfig,
    pub quotas: Vec<QuotaItem>,
    pub jpy_rate: f64,
}
```

## 3. Recommended `tauri.conf.json` Configuration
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
