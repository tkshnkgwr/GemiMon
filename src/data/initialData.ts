// UPDATE 2026-08-13: 初期データおよびデフォルト設定の定義。WebChat/Agent/API/Claude(AntiGravity)の各5時間/1週間枠を標準搭載。
import { AppConfig, QuotaItem, DailyCostRecord, ModelUsage, NotificationLog } from '../types';

export const defaultConfig: AppConfig = {
  version: "1.0.0",
  currency: "JPY",
  jpyRate: 155.0,
  monthlyBudgetUSD: 50.0, // $50 ≈ ¥7,750
  
  quotas: {
    webchat5hLimit: 50,
    webchat1wLimit: 500,
    agent5hLimit: 30,
    agent1wLimit: 250,
    apiRpmLimit: 60,
    apiRpdLimit: 1500,
    claude5hLimit: 40,
    claude1wLimit: 300,
    claudeAgent5hLimit: 25,
    claudeAgent1wLimit: 200,
  },

  alerts: {
    enabled: true,
    soundAlert: true,
    browserNotification: true,
    thresholdPercent80: true,
    thresholdPercent90: true,
    thresholdPercent100: true,
    webhookUrl: "https://ntfy.sh/gemini_windows_monitor_demo", // デモ用モバイル通知Webhook
  },

  themeMode: "dark",
  window: {
    alwaysOnTop: false,
    backgroundOpacity: 1.0,
    refreshRateSec: 5, // 低リソース消費の5秒間隔更新 (デフォルト)
    compactMiniMode: false,
    visibleMiniQuotaIds: ['webchat_5h', 'agent_5h', 'claude_5h', 'api_rpm'],
  },

  sync: {
    autoSync: true,
    syncIntervalMin: 5,
    lastSyncedAt: new Date().toISOString(),
  }
};

export const getInitialQuotas = (): QuotaItem[] => {
  const now = Date.now();
  
  // UPDATE 2026-08-13: リセット時刻の算定
  const reset5hWebchat = new Date(now + (2 * 3600 + 42 * 60 + 15) * 1000).toISOString(); // 2時間42分15秒後
  const reset1wWebchat = new Date(now + (4 * 86400 + 11 * 3600 + 0) * 1000).toISOString(); // 4日11時間後
  const reset5hAgent = new Date(now + (1 * 3600 + 18 * 60 + 30) * 1000).toISOString(); // 1時間18分30秒後
  const reset1wAgent = new Date(now + (3 * 86400 + 18 * 3600 + 0) * 1000).toISOString(); // 3日18時間後
  const resetRpm = new Date(now + 38 * 1000).toISOString(); // 38秒後
  const resetRpd = new Date(now + (14 * 3600 + 22 * 60) * 1000).toISOString(); // 14時間22分後
  const reset5hClaude = new Date(now + (3 * 3600 + 5 * 60 + 20) * 1000).toISOString(); // 3時間5分後
  const reset1wClaude = new Date(now + (5 * 86400 + 8 * 3600 + 0) * 1000).toISOString(); // 5日8時間後
  const reset5hClaudeAgent = new Date(now + (2 * 3600 + 15 * 60 + 0) * 1000).toISOString(); // 2時間15分後
  const reset1wClaudeAgent = new Date(now + (4 * 86400 + 6 * 3600 + 0) * 1000).toISOString(); // 4日6時間後

  return [
    {
      id: 'webchat_5h',
      name: 'WebChat (5時間枠)',
      category: 'WebChat',
      windowLabel: '5時間ローリング枠',
      used: 38,
      limit: 50,
      unit: '回',
      resetAt: reset5hWebchat,
    },
    {
      id: 'webchat_1w',
      name: 'WebChat (1週間枠)',
      category: 'WebChat',
      windowLabel: '7日間累積枠',
      used: 312,
      limit: 500,
      unit: '回',
      resetAt: reset1wWebchat,
    },
    {
      id: 'agent_5h',
      name: 'Agent (5時間枠)',
      category: 'Agent',
      windowLabel: '5時間ローリング枠',
      used: 24,
      limit: 30,
      unit: '実行',
      resetAt: reset5hAgent,
    },
    {
      id: 'agent_1w',
      name: 'Agent (1週間枠)',
      category: 'Agent',
      windowLabel: '7日間累積枠',
      used: 168,
      limit: 250,
      unit: '実行',
      resetAt: reset1wAgent,
    },
    {
      id: 'claude_5h',
      name: 'Claude (5時間枠 - AntiGravity)',
      category: 'Claude',
      windowLabel: '5時間ローリング枠',
      used: 28,
      limit: 40,
      unit: 'プロンプト',
      resetAt: reset5hClaude,
    },
    {
      id: 'claude_1w',
      name: 'Claude (1週間枠 - AntiGravity)',
      category: 'Claude',
      windowLabel: '7日間累積枠',
      used: 195,
      limit: 300,
      unit: 'プロンプト',
      resetAt: reset1wClaude,
    },
    {
      id: 'claude_agent_5h',
      name: 'Claude Agent (5時間枠 - AntiGravity)',
      category: 'Claude Agent',
      windowLabel: '5時間ローリング枠',
      used: 18,
      limit: 25,
      unit: '実行',
      resetAt: reset5hClaudeAgent,
    },
    {
      id: 'claude_agent_1w',
      name: 'Claude Agent (1週間枠 - AntiGravity)',
      category: 'Claude Agent',
      windowLabel: '7日間累積枠',
      used: 124,
      limit: 200,
      unit: '実行',
      resetAt: reset1wClaudeAgent,
    },
    {
      id: 'api_rpm',
      name: 'API Rate Limit (RPM)',
      category: 'API',
      windowLabel: '1分間枠 (RPM)',
      used: 18,
      limit: 60,
      unit: 'Req/min',
      resetAt: resetRpm,
    },
    {
      id: 'api_rpd',
      name: 'API Call Limit (RPD)',
      category: 'API',
      windowLabel: '1日枠 (RPD)',
      used: 1120,
      limit: 1500,
      unit: 'Req/day',
      resetAt: resetRpd,
    },
  ];
};

export const initialDailyCostHistory: DailyCostRecord[] = [
  { date: '08/06', costUSD: 1.25, apiCalls: 620, webChatPrompts: 42, agentExecutions: 15, tokensTotal: 840000 },
  { date: '08/07', costUSD: 2.10, apiCalls: 980, webChatPrompts: 55, agentExecutions: 22, tokensTotal: 1420000 },
  { date: '08/08', costUSD: 1.85, apiCalls: 850, webChatPrompts: 48, agentExecutions: 18, tokensTotal: 1210000 },
  { date: '08/09', costUSD: 3.40, apiCalls: 1450, webChatPrompts: 65, agentExecutions: 28, tokensTotal: 2350000 },
  { date: '08/10', costUSD: 4.15, apiCalls: 1820, webChatPrompts: 72, agentExecutions: 35, tokensTotal: 2980000 },
  { date: '08/11', costUSD: 5.80, apiCalls: 2240, webChatPrompts: 80, agentExecutions: 42, tokensTotal: 4100000 },
  { date: '08/12', costUSD: 6.95, apiCalls: 2680, webChatPrompts: 92, agentExecutions: 48, tokensTotal: 4850000 },
];

export const initialModelUsages: ModelUsage[] = [
  { modelName: 'gemini-3.6-flash', inputTokens: 12500000, outputTokens: 3800000, callsCount: 8450, estimatedCostUSD: 12.45 },
  { modelName: 'claude-3.7-sonnet (AntiGravity)', inputTokens: 3100000, outputTokens: 1100000, callsCount: 1420, estimatedCostUSD: 15.60 },
  { modelName: 'gemini-3.1-pro-preview', inputTokens: 2400000, outputTokens: 920000, callsCount: 1120, estimatedCostUSD: 18.20 },
  { modelName: 'agent-orchestrator', inputTokens: 1800000, outputTokens: 650000, callsCount: 850, estimatedCostUSD: 8.50 },
  { modelName: 'claude-3.5-haiku', inputTokens: 1800000, outputTokens: 420000, callsCount: 2100, estimatedCostUSD: 3.20 },
];

export const initialNotificationLogs: NotificationLog[] = [
  {
    id: 'n1',
    timestamp: new Date(Date.now() - 3600 * 1000).toLocaleTimeString(),
    title: '5時間枠警告',
    message: 'WebChat (5時間枠) が上限の76% (38/50回) に達しました。',
    level: 'warning',
    read: false,
  },
  {
    id: 'n2',
    timestamp: new Date(Date.now() - 7200 * 1000).toLocaleTimeString(),
    title: '予算アラート (80%)',
    message: '今月の概算利用料が設定予算の78% ($39.00 / ¥6,045) に達しています。',
    level: 'info',
    read: true,
  }
];
