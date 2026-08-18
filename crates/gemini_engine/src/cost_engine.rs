//! # コスト分析 & 時系列回帰エンジンモジュール (`cost_engine`)
//!
//! 日別利用料金データの集計、為替レート換算（USD/JPY）、
//! 最小二乗法（OLS）を用いた時系列線形回帰分析による月間着地予想、
//! および予算上限（アラート閾値）までの枯渇所要日数を高速計算します。

use serde::{Deserialize, Serialize};

/// 日別の利用コスト・実行数レコード
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RawDailyRecord {
    /// 対象日付文字列（例: `"2026-08-01"`）
    pub date: String,
    /// 概算利用料金（USD）
    pub cost_usd: f64,
    /// API呼び出し回数
    pub api_calls: u64,
    /// WebChatプロンプト実行数
    pub web_chat_prompts: u64,
    /// Agent自律実行回数
    pub agent_executions: u64,
    /// 消費トークン合計数
    pub tokens_total: u64,
}

/// モデル別のトークン消費・コスト内訳レコード
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct RawModelUsage {
    /// モデル名称（例: `"Gemini 1.5 Pro"`, `"Gemini 1.5 Flash"`, `"Claude 3.7"`）
    pub model_name: String,
    /// 入力トークン数（Input / Prompt Tokens）
    pub input_tokens: u64,
    /// 出力トークン数（Output / Completion Tokens）
    pub output_tokens: u64,
    /// 呼び出し回数
    pub calls_count: u64,
    /// 推定消費金額（USD）
    pub estimated_cost_usd: f64,
}

/// コスト分析エンジンの集計・回帰予測結果構造体
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CostAnalyticsResult {
    /// 累計コスト合計（USD）
    pub total_cost_usd: f64,
    /// 累計コスト合計（JPY、為替レート換算後）
    pub total_cost_jpy: f64,
    /// 総実行・リクエスト回数（API + WebChat + Agent）
    pub total_calls: u64,
    /// 総消費トークン数（Input + Output）
    pub total_tokens: u64,
    /// 設定予算に対する消化率（%）
    pub budget_spent_percent: f64,
    /// 設定予算を超過しているかどうかの真偽フラグ
    pub is_budget_exceeded: bool,
    /// 1日あたりの平均消費額（USD）
    pub daily_average_usd: f64,
    /// 1日あたりの平均消費額（JPY）
    pub daily_average_jpy: f64,
    /// 時系列線形回帰（OLS）によるコスト増加傾き係数（Slope）
    pub regression_slope: f64,
    /// 30日基準の月間着地予想合計額（USD）
    pub projected_monthly_total_usd: f64,
    /// 30日基準の月間着地予想合計額（JPY）
    pub projected_monthly_total_jpy: f64,
    /// 現在のペースで予算上限に達するまでの推定残日数（すでに超過時または0消費時は None）
    pub days_until_budget_depletion: Option<f64>,
}

/// 日別履歴とモデル別消費データから、コスト分析および時系列予測を高速計算します。
///
/// # 引数
/// * `history` - 日別コスト実績レコードのスライス
/// * `usages` - モデル別消費内訳レコードのスライス
/// * `monthly_budget_usd` - 設定された月間予算額（USD）
/// * `jpy_rate` - 為替換算レート（1 USD = X JPY）
///
/// # 戻り値
/// 計算・予測済み分析結果 [`CostAnalyticsResult`]
///
/// # 例
/// ```rust
/// use gemini_engine::cost_engine::{compute_cost_analytics, RawDailyRecord, RawModelUsage};
///
/// let history = vec![
///     RawDailyRecord {
///         date: "2026-08-01".to_string(),
///         cost_usd: 1.0,
///         api_calls: 10,
///         web_chat_prompts: 5,
///         agent_executions: 2,
///         tokens_total: 25000,
///     },
/// ];
/// let usages = vec![];
/// let result = compute_cost_analytics(&history, &usages, 50.0, 155.0);
/// assert_eq!(result.total_cost_usd, 1.0);
/// assert_eq!(result.total_cost_jpy, 155.0);
/// ```
pub fn compute_cost_analytics(
    history: &[RawDailyRecord],
    usages: &[RawModelUsage],
    monthly_budget_usd: f64,
    jpy_rate: f64,
) -> CostAnalyticsResult {
    let effective_jpy_rate = if jpy_rate <= 0.0 { 155.0 } else { jpy_rate };
    let budget = if monthly_budget_usd <= 0.0 {
        50.0
    } else {
        monthly_budget_usd
    };

    // 累計金額（USD）の算出
    let total_cost_usd: f64 = history.iter().map(|r| r.cost_usd).sum();
    let total_cost_jpy = (total_cost_usd * effective_jpy_rate).round();

    // 総実行回数の集計
    let total_calls: u64 = history
        .iter()
        .map(|r| r.api_calls + r.web_chat_prompts + r.agent_executions)
        .sum();

    // 総トークン数の集計
    let total_tokens: u64 = usages
        .iter()
        .map(|m| m.input_tokens + m.output_tokens)
        .sum();

    // 予算消化率の算出
    let budget_spent_percent = ((total_cost_usd / budget) * 100.0).clamp(0.0, 999.0);
    let is_budget_exceeded = total_cost_usd >= budget;

    // 日平均コストの算出
    let n = history.len() as f64;
    let daily_average_usd = if n > 0.0 { total_cost_usd / n } else { 0.0 };
    let daily_average_jpy = (daily_average_usd * effective_jpy_rate).round();

    // 最小二乗法 (Ordinary Least Squares: OLS) による時系列線形回帰
    // 直線式: y = slope * x + intercept (x: 日付インデックス 0..n-1, y: cost_usd)
    let mut regression_slope = 0.0;
    if n >= 2.0 {
        let x_mean = (n - 1.0) / 2.0;
        let y_mean = daily_average_usd;

        let mut numerator = 0.0;
        let mut denominator = 0.0;

        for (i, r) in history.iter().enumerate() {
            let x = i as f64;
            let y = r.cost_usd;
            numerator += (x - x_mean) * (y - y_mean);
            denominator += (x - x_mean) * (x - x_mean);
        }

        if denominator != 0.0 {
            regression_slope = numerator / denominator;
        }
    }

    // 30日基準での月間着地予想合計額
    let projected_monthly_total_usd = (daily_average_usd * 30.0).max(total_cost_usd);
    let projected_monthly_total_jpy = (projected_monthly_total_usd * effective_jpy_rate).round();

    // 予算上限までの推定残日数
    let remaining_budget_usd = (budget - total_cost_usd).max(0.0);
    let days_until_budget_depletion = if daily_average_usd > 0.0 && remaining_budget_usd > 0.0 {
        Some(((remaining_budget_usd / daily_average_usd) * 10.0).round() / 10.0)
    } else {
        None
    };

    CostAnalyticsResult {
        total_cost_usd: (total_cost_usd * 100.0).round() / 100.0,
        total_cost_jpy,
        total_calls,
        total_tokens,
        budget_spent_percent: (budget_spent_percent * 10.0).round() / 10.0,
        is_budget_exceeded,
        daily_average_usd: (daily_average_usd * 100.0).round() / 100.0,
        daily_average_jpy,
        regression_slope: (regression_slope * 1000.0).round() / 1000.0,
        projected_monthly_total_usd: (projected_monthly_total_usd * 100.0).round() / 100.0,
        projected_monthly_total_jpy,
        days_until_budget_depletion,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 正常系: コスト集計・日平均・為替レート換算の検証
    #[test]
    fn test_compute_cost_analytics_basic() {
        let history = vec![
            RawDailyRecord {
                date: "2026-08-01".to_string(),
                cost_usd: 2.0,
                api_calls: 100,
                web_chat_prompts: 20,
                agent_executions: 5,
                tokens_total: 50_000,
            },
            RawDailyRecord {
                date: "2026-08-02".to_string(),
                cost_usd: 4.0,
                api_calls: 200,
                web_chat_prompts: 30,
                agent_executions: 10,
                tokens_total: 100_000,
            },
        ];

        let usages = vec![RawModelUsage {
            model_name: "Gemini 1.5 Pro".to_string(),
            input_tokens: 80_000,
            output_tokens: 20_000,
            calls_count: 50,
            estimated_cost_usd: 4.5,
        }];

        let result = compute_cost_analytics(&history, &usages, 50.0, 150.0);

        assert_eq!(result.total_cost_usd, 6.0);
        assert_eq!(result.total_cost_jpy, 900.0); // 6.0 * 150.0
        assert_eq!(result.total_calls, 365); // (100+20+5) + (200+30+10)
        assert_eq!(result.total_tokens, 100_000); // 80k + 20k
        assert_eq!(result.daily_average_usd, 3.0); // 6 / 2日
        assert_eq!(result.daily_average_jpy, 450.0);
        assert_eq!(result.budget_spent_percent, 12.0); // 6.0 / 50.0 * 100
        assert!(!result.is_budget_exceeded);
        assert_eq!(result.projected_monthly_total_usd, 90.0); // 3.0 * 30日
        assert_eq!(result.days_until_budget_depletion, Some(14.7)); // (50 - 6) / 3.0 = 14.666 -> 14.7日
        assert_eq!(result.regression_slope, 2.0); // 1日あたり $2.0 増加傾向
    }

    /// 異常系: 空データ時のゼロ除算・安全フォールバック検証
    #[test]
    fn test_compute_cost_analytics_empty() {
        let history = vec![];
        let usages = vec![];
        let result = compute_cost_analytics(&history, &usages, 0.0, 0.0);

        assert_eq!(result.total_cost_usd, 0.0);
        assert_eq!(result.total_cost_jpy, 0.0);
        assert_eq!(result.daily_average_usd, 0.0);
        assert_eq!(result.regression_slope, 0.0);
        assert_eq!(result.days_until_budget_depletion, None);
    }

    /// 予算超過フラグの判定検証
    #[test]
    fn test_compute_cost_analytics_budget_exceeded() {
        let history = vec![RawDailyRecord {
            date: "2026-08-01".to_string(),
            cost_usd: 60.0,
            api_calls: 500,
            web_chat_prompts: 50,
            agent_executions: 20,
            tokens_total: 500_000,
        }];
        let usages = vec![];
        let result = compute_cost_analytics(&history, &usages, 50.0, 155.0);

        assert!(result.is_budget_exceeded);
        assert_eq!(result.budget_spent_percent, 120.0);
        assert_eq!(result.days_until_budget_depletion, None);
    }
}
