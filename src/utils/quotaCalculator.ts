/**
 * @file quotaCalculator.ts
 * @description クォータ使用率、消費トークン推計、およびコスト計算を行う純粋関数モジュール。
 * Rust (egui/Tauri) 移植時にそのまま `quota_calculator.rs` へ1対1対応で移植可能。
 */

/**
 * クォータ消費割合（パーセンテージ）を計算します。
 *
 * @param used - 現在の使用量
 * @param limit - 上限値
 * @returns 0から100の範囲で丸められたパーセンテージ
 */
export function calculateUsagePercentage(used: number, limit: number): number {
  if (limit <= 0) return 0;
  const pct = Math.round((used / limit) * 100);
  return Math.min(100, Math.max(0, pct));
}

/**
 * リクエスト数から推定消費トークン数を算定します。
 * 1リクエストあたり平均 2,500 トークンで計算します。
 *
 * @param requestCount - リクエスト数 / プロンプト数
 * @returns 推定トークン数
 */
export function estimateTokenCount(requestCount: number): number {
  if (requestCount <= 0) return 0;
  return requestCount * 2500;
}

/**
 * USDベースのコストを JPY（日本円）へ換算します。
 *
 * @param costUSD - ドル建てコスト
 * @param jpyRate - 為替レート (例: 155.0)
 * @returns 円建て概算金額 (小数点切り上げ)
 */
export function convertUsdToJpy(costUSD: number, jpyRate: number): number {
  if (costUSD <= 0 || jpyRate <= 0) return 0;
  return Math.ceil(costUSD * jpyRate);
}

/**
 * アラートレベルを判定します。
 *
 * @param percentage - 使用率パーセンテージ
 * @returns 'normal' | 'warning' | 'danger'
 */
export function getAlertStatusLevel(percentage: number): 'normal' | 'warning' | 'danger' {
  if (percentage >= 90) return 'danger';
  if (percentage >= 75) return 'warning';
  return 'normal';
}
