/**
 * @file types.ts
 * @description Gemini Quota & Cost Monitor アプリケーションの型定義モジュール。
 * Rust (egui/Tauri) 移植時の Struct/Enum 定義への1対1対応を保証します。
 */

/** 通貨表示モード ('USD' | 'JPY') */
export type CurrencyMode = 'USD' | 'JPY';

/**
 * AIモデルの利用枠（クォータ）を表すデータ構造
 */
export interface QuotaItem {
  /** 枠の固有識別子 */
  id: 'webchat_5h' | 'webchat_1w' | 'agent_5h' | 'agent_1w' | 'api_rpm' | 'api_rpd' | 'claude_5h' | 'claude_1w' | 'claude_agent_5h' | 'claude_agent_1w' | string;
  /** 表示名 */
  name: string;
  /** カテゴリー分類 */
  category: 'WebChat' | 'Agent' | 'API' | 'Claude' | 'Claude Agent';
  /** ウィンドウラベル ("5時間枠", "1週間枠", "1分間枠" 等) */
  windowLabel: string;
  /** 現在の使用量 */
  used: number;
  /** 上限値 */
  limit: number;
  /** 単位 ("回", "リクエスト", "プロンプト" 等) */
  unit: string;
  /** リセット時刻 (ISO 8601 文字列) */
  resetAt: string;
}

/**
 * AIモデル別トークン消費および推定コスト構造
 */
export interface ModelUsage {
  /** モデル識別名 (例: "gemini-3.6-flash", "claude-3-7-sonnet") */
  modelName: string;
  /** 入力トークン数 */
  inputTokens: number;
  /** 出力トークン数 */
  outputTokens: number;
  /** 呼び出し回数 */
  callsCount: number;
  /** 推定コスト (USD) */
  estimatedCostUSD: number;
}

/**
 * 日別コストおよびリクエスト統計レコード
 */
export interface DailyCostRecord {
  /** 日付文字列 ("YYYY-MM-DD") */
  date: string;
  /** コスト (USD) */
  costUSD: number;
  /** APIコール数 */
  apiCalls: number;
  /** WebChatプロンプト数 */
  webChatPrompts: number;
  /** Agent実行回数 */
  agentExecutions: number;
  /** 総消費トークン数 */
  tokensTotal: number;
}

/**
 * アプリケーション設定パラメータ
 */
export interface AppConfig {
  version: string;
  currency: CurrencyMode;
  /** 1 USD あたりの円換算レート */
  jpyRate: number;
  /** 月間設定予算 (USD) */
  monthlyBudgetUSD: number;
  
  /** クォータ上限設定 */
  quotas: {
    webchat5hLimit: number;
    webchat1wLimit: number;
    agent5hLimit: number;
    agent1wLimit: number;
    apiRpmLimit: number;
    apiRpdLimit: number;
    claude5hLimit: number;
    claude1wLimit: number;
    claudeAgent5hLimit: number;
    claudeAgent1wLimit: number;
  };

  /** アラート設定 */
  alerts: {
    enabled: boolean;
    soundAlert: boolean;
    browserNotification: boolean;
    thresholdPercent80: boolean;
    thresholdPercent90: boolean;
    thresholdPercent100: boolean;
    webhookUrl: string;
  };

  /** 表示テーマ ('dark' | 'light' | 'system') */
  themeMode?: 'dark' | 'light' | 'system';

  /** Windows アプリ動作設定 */
  window: {
    alwaysOnTop: boolean;
    backgroundOpacity?: number;
    refreshRateSec: number;
    compactMiniMode: boolean;
    /** 最小化（コンパクトオーバーレイ）表示時に表示するクォータ項目のIDリスト */
    visibleMiniQuotaIds?: string[];
  };

  /** 同期設定 */
  sync: {
    autoSync: boolean;
    syncIntervalMin: number;
    lastSyncedAt?: string;
  };
}

/**
 * 通知ログ構造体
 */
export interface NotificationLog {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  level: 'info' | 'warning' | 'critical';
  read: boolean;
}
