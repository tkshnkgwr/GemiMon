//! # Gemini Monitor 高速化演算クレート (`gemini_engine`)
//!
//! 本クレートは、Gemini / Claude 利用枠（Quota）のローリングリセット時間計算、
//! 消費速度（バーンレート）分析、時系列線形回帰（OLS）によるコスト着地予測、
//! および大容量 CSV ストリーム生成を Rust によるゼロオーバーヘッドで高速実行するためのライブラリです。
//!
//! WebAssembly (`wasm-bindgen`) およびネイティブ FFI (Tauri / eframe) の双方でバインド可能です。

pub mod cost_engine;
pub mod export_engine;
pub mod quota_engine;

use wasm_bindgen::prelude::*;

/// Rust 高速化エンジンのビルドバージョン文字列を返却します。
///
/// # 戻り値
/// 例: `"v1.4.0-rust-core"`
#[wasm_bindgen]
pub fn rust_engine_version() -> String {
    "v1.4.0-rust-core".to_string()
}

/// 内部コア: クォータメトリクスの計算ロジック
pub fn compute_quota_metrics_core(raw_json: &str) -> Result<String, String> {
    let items: Vec<quota_engine::RawQuotaItem> =
        serde_json::from_str(raw_json).map_err(|e| format!("JSONパースエラー: {}", e))?;
    let results = quota_engine::calculate_quota_metrics(&items);
    serde_json::to_string(&results).map_err(|e| format!("シリアライズエラー: {}", e))
}

/// 内部コア: コスト分析・回帰予測の計算ロジック
pub fn compute_cost_analytics_core(
    history_json: &str,
    usages_json: &str,
    monthly_budget_usd: f64,
    jpy_rate: f64,
) -> Result<String, String> {
    let history: Vec<cost_engine::RawDailyRecord> =
        serde_json::from_str(history_json).map_err(|e| format!("コスト履歴パースエラー: {}", e))?;
    let usages: Vec<cost_engine::RawModelUsage> =
        serde_json::from_str(usages_json).map_err(|e| format!("モデル内訳パースエラー: {}", e))?;
    let result =
        cost_engine::compute_cost_analytics(&history, &usages, monthly_budget_usd, jpy_rate);
    serde_json::to_string(&result).map_err(|e| format!("シリアライズエラー: {}", e))
}

/// 内部コア: CSV ストリーム生成ロジック
pub fn generate_csv_core(
    quotas_json: &str,
    history_json: &str,
    usages_json: &str,
    jpy_rate: f64,
) -> Result<String, String> {
    let quotas: Vec<quota_engine::RawQuotaItem> = serde_json::from_str(quotas_json)
        .map_err(|e| format!("クォータ情報パースエラー: {}", e))?;
    let history: Vec<cost_engine::RawDailyRecord> =
        serde_json::from_str(history_json).map_err(|e| format!("コスト履歴パースエラー: {}", e))?;
    let usages: Vec<cost_engine::RawModelUsage> =
        serde_json::from_str(usages_json).map_err(|e| format!("モデル内訳パースエラー: {}", e))?;
    Ok(export_engine::generate_csv_export(
        &quotas, &history, &usages, jpy_rate,
    ))
}

/// JSON 文字列形式でクォータ一覧を受け取り、メトリクス計算結果を JSON 文字列として返却します。
#[wasm_bindgen]
pub fn rust_compute_quota_metrics(raw_json: &str) -> Result<String, JsValue> {
    compute_quota_metrics_core(raw_json).map_err(|e| JsValue::from_str(&e))
}

/// 日別コスト履歴とモデル別消費内訳の JSON 文字列を受け取り、コスト分析・回帰予測結果を JSON 文字列として返却します。
#[wasm_bindgen]
pub fn rust_compute_cost_analytics(
    history_json: &str,
    usages_json: &str,
    monthly_budget_usd: f64,
    jpy_rate: f64,
) -> Result<String, JsValue> {
    compute_cost_analytics_core(history_json, usages_json, monthly_budget_usd, jpy_rate)
        .map_err(|e| JsValue::from_str(&e))
}

/// 各種データの JSON 文字列を受け取り、UTF-8 BOM 付き CSV ストリーム文字列を生成します。
#[wasm_bindgen]
pub fn rust_generate_csv(
    quotas_json: &str,
    history_json: &str,
    usages_json: &str,
    jpy_rate: f64,
) -> Result<String, JsValue> {
    generate_csv_core(quotas_json, history_json, usages_json, jpy_rate)
        .map_err(|e| JsValue::from_str(&e))
}

/// N回ループのストレステストを実行し、Rust コアのスループット性能をベンチマーク測定します。
#[wasm_bindgen]
pub fn rust_benchmark_compute(iterations: u32) -> f64 {
    let dummy_item = quota_engine::RawQuotaItem {
        id: "webchat_5h".to_string(),
        name: "WebChat".to_string(),
        category: "WebChat".to_string(),
        window_label: "5時間枠".to_string(),
        used: 42.0,
        limit: 50.0,
        unit: "回".to_string(),
        reset_at: "2026-08-14T18:00:00Z".to_string(),
    };
    let items = vec![dummy_item; 10];
    let mut accumulator = 0.0;
    for _ in 0..iterations {
        let metrics = quota_engine::calculate_quota_metrics(&items);
        if let Some(first) = metrics.first() {
            accumulator += first.usage_percentage;
        }
    }
    accumulator
}

#[cfg(test)]
mod tests {
    use super::*;

    /// バージョン返却関数の検証
    #[test]
    fn test_rust_engine_version() {
        assert_eq!(rust_engine_version(), "v1.4.0-rust-core");
    }

    /// JSON インターフェース経由でのクォータ計算検証
    #[test]
    fn test_rust_compute_quota_metrics_json() {
        let json_input = r#"[
            {
                "id": "webchat_5h",
                "name": "WebChat",
                "category": "WebChat",
                "window_label": "5時間枠",
                "used": 40.0,
                "limit": 50.0,
                "unit": "回",
                "reset_at": "2026-08-14T18:00:00Z"
            }
        ]"#;

        let result_str = compute_quota_metrics_core(json_input).expect("JSON計算が成功すること");
        assert!(result_str.contains("\"usage_percentage\":80.0"));
        assert!(result_str.contains("\"alert_level\":\"warning\""));
    }

    /// JSON インターフェース経由での不正JSONパースエラー検証
    #[test]
    fn test_rust_compute_quota_metrics_invalid_json() {
        let invalid_json = "{ invalid_json }";
        let result = compute_quota_metrics_core(invalid_json);
        assert!(result.is_err());
    }

    /// JSON インターフェース経由でのコスト分析 & 回帰計算検証
    #[test]
    fn test_rust_compute_cost_analytics_json() {
        let history_json = r#"[
            {
                "date": "2026-08-01",
                "cost_usd": 3.0,
                "api_calls": 50,
                "web_chat_prompts": 10,
                "agent_executions": 2,
                "tokens_total": 25000
            }
        ]"#;
        let usages_json = r#"[]"#;

        let result_str = compute_cost_analytics_core(history_json, usages_json, 60.0, 150.0)
            .expect("コスト計算JSONが成功すること");
        assert!(result_str.contains("\"total_cost_usd\":3.0"));
        assert!(result_str.contains("\"total_cost_jpy\":450.0"));
        assert!(result_str.contains("\"is_budget_exceeded\":false"));
    }

    /// ベンチマーク実行ルーチンの正常稼働検証
    #[test]
    fn test_rust_benchmark_compute() {
        let val = rust_benchmark_compute(100);
        assert!(val > 0.0);
    }
}
