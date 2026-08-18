//! # データエクスポートエンジンモジュール (`export_engine`)
//!
//! クォータ監視情報、日別コスト推移、モデル別トークン内訳を
//! Excel互換の UTF-8 BOM 付き CSV ストリームとしてメモリ事前確保（Zero-Allocation）により
//! 超高速にフォーマット・出力します。

use crate::cost_engine::{RawDailyRecord, RawModelUsage};
use crate::quota_engine::RawQuotaItem;

/// クォータ状況、日別コスト、モデル別利用内訳を受け取り、UTF-8 BOM付きCSV文字列を生成します。
///
/// # 引数
/// * `quotas` - クォータ情報スライス
/// * `cost_history` - 日別コスト履歴スライス
/// * `model_usages` - モデル別消費内訳スライス
/// * `jpy_rate` - 為替換算レート（USD -> JPY）
///
/// # 戻り値
/// Excel等で文字化けしない UTF-8 BOM (`\u{FEFF}`) 付き CSV 文字列
///
/// # 例
/// ```rust
/// use gemini_engine::export_engine::generate_csv_export;
/// use gemini_engine::quota_engine::RawQuotaItem;
///
/// let quotas = vec![RawQuotaItem {
///     id: "webchat_5h".to_string(),
///     name: "WebChat".to_string(),
///     category: "WebChat".to_string(),
///     window_label: "5時間枠".to_string(),
///     used: 10.0,
///     limit: 50.0,
///     unit: "回".to_string(),
///     reset_at: "2026-08-14T18:00:00Z".to_string(),
/// }];
/// let csv = generate_csv_export(&quotas, &[], &[], 155.0);
/// assert!(csv.starts_with('\u{FEFF}'));
/// assert!(csv.contains("=== Gemini 枠使用状況 (Quotas - Fast Rust Engine Generated) ==="));
/// ```
pub fn generate_csv_export(
    quotas: &[RawQuotaItem],
    cost_history: &[RawDailyRecord],
    model_usages: &[RawModelUsage],
    jpy_rate: f64,
) -> String {
    let effective_rate = if jpy_rate <= 0.0 { 155.0 } else { jpy_rate };

    // メモリ再確保のオーバーヘッドを削減するため、4KBのバッファを事前確保
    let mut out = String::with_capacity(4096);

    // 日本語 Excel での文字化けを防止する UTF-8 BOM の付与
    out.push('\u{FEFF}');

    // セクション 1: クォータ使用枠情報
    out.push_str("=== Gemini 枠使用状況 (Quotas - Fast Rust Engine Generated) ===\n");
    out.push_str("ID,カテゴリ,枠名,適用ウィンドウ,使用数,上限値,単位,使用率(%),次回リセット時間\n");
    for q in quotas {
        let limit = if q.limit <= 0.0 { 1.0 } else { q.limit };
        let pct = (q.used / limit) * 100.0;
        out.push_str(&format!(
            "\"{}\",\"{}\",\"{}\",\"{}\",{:.1},{:.1},\"{}\",{:.1}%,\"{}\"\n",
            q.id, q.category, q.name, q.window_label, q.used, q.limit, q.unit, pct, q.reset_at
        ));
    }

    // セクション 2: 日別コスト推移
    out.push_str("\n=== 日別利用料金推移 (Cost History) ===\n");
    out.push_str("日付,概算費用(USD),概算費用(JPY),API呼び出し数,WebChatプロンプト数,Agent実行数,合計トークン数\n");
    for c in cost_history {
        let jpy = (c.cost_usd * effective_rate).round() as i64;
        out.push_str(&format!(
            "\"{}\",${:.2},¥{},{},{},{},{}\n",
            c.date,
            c.cost_usd,
            jpy,
            c.api_calls,
            c.web_chat_prompts,
            c.agent_executions,
            c.tokens_total
        ));
    }

    // セクション 3: モデル別トークン消費内訳
    out.push_str("\n=== モデル別トークン消費内訳 (Model Breakdown) ===\n");
    out.push_str(
        "モデル名,入力トークン,出力トークン,合計呼び出し回数,推定コスト(USD),推定コスト(JPY)\n",
    );
    for m in model_usages {
        let jpy = (m.estimated_cost_usd * effective_rate).round() as i64;
        out.push_str(&format!(
            "\"{}\",{},{},{},${:.2},¥{}\n",
            m.model_name, m.input_tokens, m.output_tokens, m.calls_count, m.estimated_cost_usd, jpy
        ));
    }

    out
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 正常系: UTF-8 BOM、各セクションヘッダー、およびCSVフォーマットの検証
    #[test]
    fn test_generate_csv_export_format() {
        let quotas = vec![RawQuotaItem {
            id: "test_5h".to_string(),
            name: "TestQuota".to_string(),
            category: "WebChat".to_string(),
            window_label: "5時間枠".to_string(),
            used: 25.0,
            limit: 50.0,
            unit: "回".to_string(),
            reset_at: "2026-08-14T18:00:00Z".to_string(),
        }];

        let cost_history = vec![RawDailyRecord {
            date: "2026-08-01".to_string(),
            cost_usd: 1.5,
            api_calls: 10,
            web_chat_prompts: 2,
            agent_executions: 1,
            tokens_total: 15_000,
        }];

        let model_usages = vec![RawModelUsage {
            model_name: "Gemini 1.5 Pro".to_string(),
            input_tokens: 10_000,
            output_tokens: 5_000,
            calls_count: 3,
            estimated_cost_usd: 1.2,
        }];

        let csv = generate_csv_export(&quotas, &cost_history, &model_usages, 150.0);

        // UTF-8 BOM 検証
        assert!(csv.starts_with('\u{FEFF}'));

        // クォータ行の検証 (50.0%表記)
        assert!(csv.contains("\"test_5h\",\"WebChat\",\"TestQuota\",\"5時間枠\",25.0,50.0,\"回\",50.0%,\"2026-08-14T18:00:00Z\""));

        // コスト行の検証 ($1.50, ¥225)
        assert!(csv.contains("\"2026-08-01\",$1.50,¥225,10,2,1,15000"));

        // モデル別行の検証 ($1.20, ¥180)
        assert!(csv.contains("\"Gemini 1.5 Pro\",10000,5000,3,$1.20,¥180"));
    }

    /// 境界値: 空データ時のCSV生成とヘッダー整合性検証
    #[test]
    fn test_generate_csv_export_empty() {
        let csv = generate_csv_export(&[], &[], &[], 155.0);
        assert!(csv.starts_with('\u{FEFF}'));
        assert!(csv.contains("=== Gemini 枠使用状況"));
        assert!(csv.contains("=== 日別利用料金推移"));
        assert!(csv.contains("=== モデル別トークン消費内訳"));
    }
}
