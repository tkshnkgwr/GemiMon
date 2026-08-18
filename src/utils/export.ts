/**
 * @file export.ts
 * @description Rust Engine連携による高速データエクスポート機能（CSV / JSON形式）および設定ファイルのインポート・復元処理。
 */

import { AppConfig, QuotaItem, DailyCostRecord, ModelUsage, NotificationLog } from '../types';
import { rustEngine } from '../rust/rustEngine';

/**
 * クォータ・コスト・モデル内訳データを UTF-8 BOM 付き CSV ファイルとしてエクスポートします。
 * 高速ストリーム生成は Rust WebAssembly コアにオフロードされます。
 *
 * @param quotas - クォータ一覧
 * @param costHistory - 日別コスト履歴
 * @param modelUsages - モデル別内訳
 * @param jpyRate - USD/JPY 為替レート
 */
export function exportToCsv(
  quotas: QuotaItem[],
  costHistory: DailyCostRecord[],
  modelUsages: ModelUsage[],
  jpyRate: number
) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  // Rust Engine による高速CSVストリーム生成 (UTF-8 BOM付き)
  const csvContent = rustEngine.generateCsvExport(quotas, costHistory, modelUsages, jpyRate);

  // ファイルダウンロードの実行
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `gemini_monitor_export_${timestamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 全設定・クォータ・履歴・ログをバックアップ用 JSON ファイルとしてエクスポートします。
 *
 * @param config - アプリ設定
 * @param quotas - クォータ一覧
 * @param costHistory - コスト履歴
 * @param modelUsages - モデル別内訳
 * @param notifications - 通知ログ一覧
 */
export function exportToJson(
  config: AppConfig,
  quotas: QuotaItem[],
  costHistory: DailyCostRecord[],
  modelUsages: ModelUsage[],
  notifications: NotificationLog[]
) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  const exportData = {
    app: "Gemini Quota & Cost Monitor Windows Tool",
    exportedAt: new Date().toISOString(),
    config,
    quotas,
    costHistory,
    modelUsages,
    notifications,
  };

  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `gemini_monitor_config_${timestamp}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
