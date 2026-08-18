//! # クォータ演算エンジンモジュール (`quota_engine`)
//!
//! Gemini / Claude / AntiGravity の利用枠（5時間ローリング枠および1週間枠）の
//! スライディングウィンドウ計算、トークン換算、消費速度（バーンレート）、
//! および枠枯渇までの予測時間を超高速に算出します。

use serde::{Deserialize, Serialize};

/// TypeScript / UI状態から渡される生のクォータ情報構造体
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RawQuotaItem {
    /// クォータの一意識別子（例: `"webchat_5h"`, `"agent_5h"`, `"webchat_1w"`）
    pub id: String,
    /// 表示用モデル・枠名称（例: `"WebChat"`, `"Agent"`, `"Claude"`）
    pub name: String,
    /// カテゴリ種別（例: `"WebChat"`, `"Agent"`, `"Claude"`, `"API"`）
    pub category: String,
    /// 適用ウィンドウの表示ラベル（例: `"5時間枠"`, `"1週間枠"`）
    pub window_label: String,
    /// 現在の消費プロンプト数 / リクエスト数
    pub used: f64,
    /// 上限プロンプト数 / 制限値
    pub limit: f64,
    /// 単位（例: `"回"`, `"RPM"`, `"RPD"`）
    pub unit: String,
    /// 次回リセット予定時刻（ISO 8601 文字列）
    pub reset_at: String,
}

/// Rust エンジンによって計算されたクォータメトリクス
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ComputedQuotaMetric {
    /// クォータの一意識別子
    pub id: String,
    /// 表示用モデル・枠名称
    pub name: String,
    /// カテゴリ種別
    pub category: String,
    /// 使用率（0.0 〜 100.0% にクランプ、小数点第1位まで）
    pub usage_percentage: f64,
    /// 推定消費トークン数（1リクエストあたり 2,500 トークン換算）
    pub used_tokens: u64,
    /// 上限推定トークン数
    pub limit_tokens: u64,
    /// 残り利用可能回数（0未満にならないようクリップ）
    pub remaining_items: f64,
    /// 警告レベル（`"normal"` | `"warning"` | `"danger"` | `"critical"`）
    pub alert_level: String,
    /// 1時間あたりの消費速度（バーンレート）
    pub burn_rate_per_hour: f64,
    /// 現在の消費ペースにおける枠枯渇までの推定所要時間（分単位、未消費時は None）
    pub estimated_depletion_minutes: Option<f64>,
}

/// 1プロンプト / 1リクエストあたりの平均推定トークン消費数
pub const TOKENS_PER_REQUEST: u64 = 2_500;

/// クォータ配列を受け取り、使用率・トークン換算・バーンレート・枯渇予測時間を一括高速算出します。
///
/// # 引数
/// * `items` - 監視対象の [`RawQuotaItem`] スライス
///
/// # 戻り値
/// 計算済みメトリクス [`ComputedQuotaMetric`] のベクター
///
/// # 例
/// ```rust
/// use gemini_engine::quota_engine::{calculate_quota_metrics, RawQuotaItem};
///
/// let items = vec![RawQuotaItem {
///     id: "webchat_5h".to_string(),
///     name: "WebChat".to_string(),
///     category: "WebChat".to_string(),
///     window_label: "5時間枠".to_string(),
///     used: 40.0,
///     limit: 50.0,
///     unit: "回".to_string(),
///     reset_at: "2026-08-14T18:00:00Z".to_string(),
/// }];
///
/// let metrics = calculate_quota_metrics(&items);
/// assert_eq!(metrics[0].usage_percentage, 80.0);
/// assert_eq!(metrics[0].alert_level, "warning");
/// ```
pub fn calculate_quota_metrics(items: &[RawQuotaItem]) -> Vec<ComputedQuotaMetric> {
    items
        .iter()
        .map(|item| {
            // ゼロ除算防止: limit が 0 以下の場合は安全のため 1.0 として扱う
            let safe_limit = if item.limit <= 0.0 { 1.0 } else { item.limit };
            let usage_pct = ((item.used / safe_limit) * 100.0).clamp(0.0, 100.0);

            // トークン換算値の計算（2,500 tokens / request）
            let used_tokens = (item.used.max(0.0) as u64) * TOKENS_PER_REQUEST;
            let limit_tokens = (safe_limit as u64) * TOKENS_PER_REQUEST;
            let remaining_items = (safe_limit - item.used).max(0.0);

            // 使用率に応じたアラート段階の判定
            let alert_level = if usage_pct >= 95.0 {
                "critical"
            } else if usage_pct >= 90.0 {
                "danger"
            } else if usage_pct >= 75.0 {
                "warning"
            } else {
                "normal"
            };

            // ウィンドウ時間（5時間枠なら5.0h、1週間枠なら168.0h、それ以外は1.0h）の判定
            let window_hours = if item.id.contains("5h") {
                5.0
            } else if item.id.contains("1w") {
                168.0
            } else {
                1.0
            };

            // 1時間あたりの消費速度（バーンレート）
            let burn_rate_per_hour = item.used / window_hours;

            // 残り枠数とバーンレートから枯渇予測時間（分）を算出
            let estimated_depletion_minutes = if burn_rate_per_hour > 0.0 && remaining_items > 0.0 {
                Some(((remaining_items / burn_rate_per_hour) * 60.0 * 10.0).round() / 10.0)
            } else {
                None
            };

            ComputedQuotaMetric {
                id: item.id.clone(),
                name: item.name.clone(),
                category: item.category.clone(),
                usage_percentage: (usage_pct * 10.0).round() / 10.0,
                used_tokens,
                limit_tokens,
                remaining_items: (remaining_items * 10.0).round() / 10.0,
                alert_level: alert_level.to_string(),
                burn_rate_per_hour: (burn_rate_per_hour * 100.0).round() / 100.0,
                estimated_depletion_minutes,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 正常系: 5時間枠の基本計算・トークン換算・警告レベルの検証
    #[test]
    fn test_calculate_quota_metrics_normal() {
        let items = vec![
            RawQuotaItem {
                id: "webchat_5h".to_string(),
                name: "WebChat".to_string(),
                category: "WebChat".to_string(),
                window_label: "5時間枠".to_string(),
                used: 25.0,
                limit: 50.0,
                unit: "回".to_string(),
                reset_at: "2026-08-14T18:00:00Z".to_string(),
            },
            RawQuotaItem {
                id: "agent_5h".to_string(),
                name: "Agent".to_string(),
                category: "Agent".to_string(),
                window_label: "5時間枠".to_string(),
                used: 46.0,
                limit: 50.0,
                unit: "回".to_string(),
                reset_at: "2026-08-14T18:00:00Z".to_string(),
            },
        ];

        let results = calculate_quota_metrics(&items);
        assert_eq!(results.len(), 2);

        // WebChat (50%使用 -> normal)
        assert_eq!(results[0].usage_percentage, 50.0);
        assert_eq!(results[0].used_tokens, 25 * TOKENS_PER_REQUEST);
        assert_eq!(results[0].limit_tokens, 50 * TOKENS_PER_REQUEST);
        assert_eq!(results[0].remaining_items, 25.0);
        assert_eq!(results[0].alert_level, "normal");
        assert_eq!(results[0].burn_rate_per_hour, 5.0); // 25 / 5h
        assert_eq!(results[0].estimated_depletion_minutes, Some(300.0)); // 25 / 5 * 60 = 300分

        // Agent (92%使用 -> danger)
        assert_eq!(results[1].usage_percentage, 92.0);
        assert_eq!(results[1].alert_level, "danger");
    }

    /// 異常系・境界値: 上限値が0または負数の場合のゼロ除算ガード検証
    #[test]
    fn test_calculate_quota_metrics_zero_limit() {
        let items = vec![RawQuotaItem {
            id: "zero_limit".to_string(),
            name: "Test Zero".to_string(),
            category: "Test".to_string(),
            window_label: "5時間枠".to_string(),
            used: 0.0,
            limit: 0.0,
            unit: "回".to_string(),
            reset_at: "".to_string(),
        }];

        let results = calculate_quota_metrics(&items);
        assert_eq!(results[0].usage_percentage, 0.0);
        assert_eq!(results[0].alert_level, "normal");
    }

    /// 境界値: 上限超過（Over-limit）時の100%クランプ検証
    #[test]
    fn test_calculate_quota_metrics_over_limit() {
        let items = vec![RawQuotaItem {
            id: "over_limit".to_string(),
            name: "Over Limit".to_string(),
            category: "WebChat".to_string(),
            window_label: "5時間枠".to_string(),
            used: 60.0,
            limit: 50.0,
            unit: "回".to_string(),
            reset_at: "".to_string(),
        }];

        let results = calculate_quota_metrics(&items);
        assert_eq!(results[0].usage_percentage, 100.0);
        assert_eq!(results[0].alert_level, "critical");
        assert_eq!(results[0].remaining_items, 0.0);
    }

    /// 1週間枠（168時間）のバーンレート計算検証
    #[test]
    fn test_calculate_quota_metrics_weekly() {
        let items = vec![RawQuotaItem {
            id: "webchat_1w".to_string(),
            name: "WebChat Weekly".to_string(),
            category: "WebChat".to_string(),
            window_label: "1週間枠".to_string(),
            used: 168.0,
            limit: 300.0,
            unit: "回".to_string(),
            reset_at: "2026-08-21T00:00:00Z".to_string(),
        }];

        let results = calculate_quota_metrics(&items);
        assert_eq!(results[0].burn_rate_per_hour, 1.0); // 168 / 168h = 1.0 回/h
    }
}
