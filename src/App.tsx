// UPDATE 2026-08-14: 使用枠状況のコンパクト化およびAPI利用料金・推移分析の画面分離（専用タブ・画面切り替え）。Windowsネイティブ低リソース仕様。

import React, { useState, useEffect } from 'react';
import { TitleBar } from './components/TitleBar';
import { QuotaCard } from './components/QuotaCard';
import { CostAnalysis } from './components/CostAnalysis';
import { SettingsModal } from './components/SettingsModal';
import { HelpModal } from './components/HelpModal';
import { MiniWidget } from './components/MiniWidget';
import { NotificationDrawer } from './components/NotificationDrawer';
import { defaultConfig, getInitialQuotas, initialDailyCostHistory, initialModelUsages, initialNotificationLogs } from './data/initialData';
import { AppConfig, QuotaItem, DailyCostRecord, ModelUsage, NotificationLog } from './types';
import { exportToCsv } from './utils/export';
import { playAudioAlert, sendMobilePushNotification, triggerDesktopNotification } from './utils/notifications';
import { rustEngine } from './rust/rustEngine';
import { Bell, RefreshCw, Zap, Download, Layers, ShieldCheck, Cpu, Sun, Moon, Monitor, TrendingUp, HelpCircle, Coins } from 'lucide-react';

export default function App() {
  // ストレージおよび状態の初期化
  const [config, setConfig] = useState<AppConfig>(() => {
    const saved = localStorage.getItem('gemini_monitor_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved config JSON:", e);
      }
    }
    return defaultConfig;
  });

  const [quotas, setQuotas] = useState<QuotaItem[]>(() => {
    const initial = getInitialQuotas();
    const saved = localStorage.getItem('gemini_monitor_quotas');
    if (saved) {
      try {
        const parsed: QuotaItem[] = JSON.parse(saved);
        const merged = initial.map((initItem) => {
          const found = parsed.find((q) => q.id === initItem.id);
          return found ? found : initItem;
        });
        return merged;
      } catch (e) {
        console.error("Failed to parse saved quotas JSON:", e);
      }
    }
    return initial;
  });

  const [costHistory, setCostHistory] = useState<DailyCostRecord[]>(initialDailyCostHistory);
  const [modelUsages, setModelUsages] = useState<ModelUsage[]>(initialModelUsages);
  const [notifications, setNotifications] = useState<NotificationLog[]>(initialNotificationLogs);

  // UPDATE 2026-08-14: 画面表示モード ('quotas': 使用枠モニター画面, 'cost': 利用料金・推移分析画面)
  const [activeScreen, setActiveScreen] = useState<'quotas' | 'cost'>('quotas');

  // UIモーダル・ドロワー表示状態
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [tick, setTick] = useState(0);

  // LocalStorage永続化
  useEffect(() => {
    localStorage.setItem('gemini_monitor_config', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem('gemini_monitor_quotas', JSON.stringify(quotas));
  }, [quotas]);

  // 低リソースタイマー周期（リセットカウントダウン用）
  useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, (config.window.refreshRateSec || 1) * 1000);
    return () => clearInterval(interval);
  }, [config.window.refreshRateSec]);

  // 設定変更に伴う枠上限値の同期
  const handleUpdateConfig = (newConfig: AppConfig) => {
    setConfig(newConfig);
    setQuotas((prev) =>
      prev.map((q) => {
        if (q.id === 'webchat_5h') return { ...q, limit: newConfig.quotas.webchat5hLimit };
        if (q.id === 'webchat_1w') return { ...q, limit: newConfig.quotas.webchat1wLimit };
        if (q.id === 'agent_5h') return { ...q, limit: newConfig.quotas.agent5hLimit };
        if (q.id === 'agent_1w') return { ...q, limit: newConfig.quotas.agent1wLimit };
        if (q.id === 'claude_5h') return { ...q, limit: newConfig.quotas.claude5hLimit };
        if (q.id === 'claude_1w') return { ...q, limit: newConfig.quotas.claude1wLimit };
        if (q.id === 'claude_agent_5h') return { ...q, limit: newConfig.quotas.claudeAgent5hLimit || 25 };
        if (q.id === 'claude_agent_1w') return { ...q, limit: newConfig.quotas.claudeAgent1wLimit || 200 };
        if (q.id === 'api_rpm') return { ...q, limit: newConfig.quotas.apiRpmLimit };
        if (q.id === 'api_rpd') return { ...q, limit: newConfig.quotas.apiRpdLimit };
        return q;
      })
    );
  };

  // 枠消費シミュレーション & 警告自動判定
  const handleSimulateConsume = (id: string, amount: number) => {
    setQuotas((prev) =>
      prev.map((q) => {
        if (q.id === id) {
          const newUsed = Math.min(q.limit, q.used + amount);
          const newPct = Math.round((newUsed / q.limit) * 100);

          if (newPct >= 90 && (q.used / q.limit) * 100 < 90) {
            triggerAlert(
              `🚨 ${q.name} 限界アラート`,
              `${q.name} の消費率が ${newPct}% (${newUsed}/${q.limit}) に達しました！`,
              'critical'
            );
          } else if (newPct >= 75 && (q.used / q.limit) * 100 < 75) {
            triggerAlert(
              `⚠️ ${q.name} 75%警告`,
              `${q.name} の消費率が ${newPct}% (${newUsed}/${q.limit}) に達しています。`,
              'warning'
            );
          }

          return { ...q, used: newUsed };
        }
        return q;
      })
    );

    // コスト増加シミュレーション
    const addedCost = amount * 0.05;
    setCostHistory((prev) => {
      const copy = [...prev];
      const last = copy[copy.length - 1];
      if (last) {
        last.costUSD += addedCost;
        last.apiCalls += amount;
        last.tokensTotal += amount * 1500;
      }
      return copy;
    });
  };

  // アラート発動ヘルパー
  const triggerAlert = (title: string, message: string, level: 'info' | 'warning' | 'critical') => {
    if (config.alerts.soundAlert) {
      playAudioAlert(level === 'critical' ? 'critical' : 'warning');
    }
    if (config.alerts.browserNotification) {
      triggerDesktopNotification(title, message);
    }
    if (config.alerts.enabled && config.alerts.webhookUrl) {
      sendMobilePushNotification(config.alerts.webhookUrl, title, message, level);
    }
    const newLog: NotificationLog = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString('ja-JP'),
      title,
      message,
      level,
      read: false,
    };
    setNotifications((prev) => [newLog, ...prev]);
  };

  const handleResetQuota = (id: string) => {
    setQuotas((prev) =>
      prev.map((q) => {
        if (q.id === id) {
          const hours = q.id.includes('5h') ? 5 : q.id.includes('1w') ? 168 : 1;
          const newReset = new Date(Date.now() + hours * 3600 * 1000).toISOString();
          return { ...q, used: 0, resetAt: newReset };
        }
        return q;
      })
    );
  };

  const handleSimulateSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setConfig((c) => ({
        ...c,
        sync: { ...c.sync, lastSyncedAt: new Date().toISOString() },
      }));
    }, 800);
  };

  const handleToggleCurrency = () => {
    setConfig((c) => ({
      ...c,
      currency: c.currency === 'USD' ? 'JPY' : 'USD',
    }));
  };

  const getQuotaPair = (idShort: string, idLong: string) => {
    const initial = getInitialQuotas();
    const shortQ = quotas.find((q) => q.id === idShort) || initial.find((q) => q.id === idShort);
    const longQ = quotas.find((q) => q.id === idLong) || initial.find((q) => q.id === idLong);
    return { shortQ, longQ };
  };

  const webchatPair = getQuotaPair('webchat_5h', 'webchat_1w');
  const agentPair = getQuotaPair('agent_5h', 'agent_1w');
  const claudePair = getQuotaPair('claude_5h', 'claude_1w');
  const claudeAgentPair = getQuotaPair('claude_agent_5h', 'claude_agent_1w');
  const apiPair = getQuotaPair('api_rpm', 'api_rpd');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const themeMode = config.themeMode || 'dark';
  const systemPrefersDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isLight = themeMode === 'light' || (themeMode === 'system' && !systemPrefersDark);

  const handleToggleTheme = () => {
    let nextTheme: 'dark' | 'light' | 'system' = 'dark';
    if (themeMode === 'dark') nextTheme = 'light';
    else if (themeMode === 'light') nextTheme = 'system';
    else nextTheme = 'dark';
    handleUpdateConfig({ ...config, themeMode: nextTheme });
  };

  // コスト計算（ミニインサイト用）
  const costAnalytics = rustEngine.computeCostAnalytics(
    costHistory,
    modelUsages,
    config.monthlyBudgetUSD,
    config.jpyRate
  );

  return (
    <div
      className={`min-h-screen flex flex-col font-sans transition-colors duration-200 select-none relative overflow-x-hidden ${
        isLight ? 'bg-slate-100 text-slate-900 light' : 'bg-slate-950 text-slate-100 dark'
      }`}
      style={{ colorScheme: isLight ? 'light' : 'dark' }}
    >
      {/* タイトルバーコンポーネント */}
      <TitleBar
        config={config}
        onUpdateConfig={handleUpdateConfig}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onToggleMiniMode={() => handleUpdateConfig({ ...config, window: { ...config.window, compactMiniMode: !config.window.compactMiniMode } })}
        isMiniMode={config.window.compactMiniMode}
        onSimulateSync={handleSimulateSync}
        isSyncing={isSyncing}
        isLight={isLight}
        activeScreen={activeScreen}
        onSelectScreen={setActiveScreen}
      />

      {/* メインコンテナ */}
      <main className="flex-1 p-3 sm:p-4 md:p-5 max-w-7xl mx-auto w-full space-y-4">
        {/* ナビゲーション & ツールバー */}
        <div className={`flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl border shadow-sm transition-colors ${
          isLight ? 'bg-white border-slate-200' : 'bg-slate-900/70 border-slate-800 backdrop-blur-md'
        }`}>
          {/* 左側: 現在の画面表示 */}
          <div className="flex items-center space-x-2">
            <div className={`px-2.5 py-1 rounded-lg border text-xs font-mono font-bold flex items-center space-x-1.5 ${
              isLight ? 'bg-cyan-50 border-cyan-200 text-cyan-800' : 'bg-cyan-950/60 border-cyan-800/80 text-cyan-300'
            }`}>
              {activeScreen === 'quotas' ? <Layers className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
              <span>{activeScreen === 'quotas' ? '使用枠モニター' : '利用料金・推移分析'}</span>
            </div>
            <span className="text-[11px] font-mono text-slate-500 hidden sm:inline">
              更新: {config.window.refreshRateSec || 1}秒周期
            </span>
          </div>

          {/* 右側操作ボタングループ (ヘルプ → 表示モード → 出力 → 通知) */}
          <div className="flex items-center space-x-1.5 justify-end">
            {/* 1. ヘルプボタン (表示モードボタンの左) */}
            <button
              onClick={() => setIsHelpOpen(true)}
              className={`px-2.5 py-1.5 rounded-lg border transition text-xs font-mono flex items-center space-x-1 active:scale-95 ${
                isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              title="ヘルプ・バージョン・使い方"
            >
              <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[11px] hidden md:inline">ヘルプ</span>
            </button>

            {/* 2. 表示モード切替ボタン */}
            <button
              onClick={handleToggleTheme}
              className={`px-2.5 py-1.5 rounded-lg border transition text-xs font-mono flex items-center space-x-1 active:scale-95 ${
                isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              title={`表示テーマ切替 (現在: ${themeMode})`}
            >
              {themeMode === 'dark' && <Moon className="w-3.5 h-3.5 text-cyan-400" />}
              {themeMode === 'light' && <Sun className="w-3.5 h-3.5 text-amber-500" />}
              {themeMode === 'system' && <Monitor className="w-3.5 h-3.5 text-purple-400" />}
              <span className="text-[11px] hidden md:inline">
                {themeMode === 'dark' ? 'ダーク' : themeMode === 'light' ? 'ライト' : 'OS'}
              </span>
            </button>

            {/* 3. 出力ボタン (通知ボタンの左) */}
            <button
              onClick={() => exportToCsv(quotas, costHistory, modelUsages, config.jpyRate)}
              className={`px-2.5 py-1.5 rounded-lg border transition text-xs font-mono flex items-center space-x-1 active:scale-95 ${
                isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              title="CSV データ出力"
            >
              <Download className="w-3.5 h-3.5 text-green-500" />
              <span className="text-[11px] hidden sm:inline">出力</span>
            </button>

            {/* 4. 通知ボタン */}
            <button
              onClick={() => setIsNotificationsOpen(true)}
              className={`relative p-1.5 rounded-lg border transition text-xs font-mono ${
                isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
              title="通知履歴"
            >
              <Bell className="w-4 h-4 text-cyan-400" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white font-bold text-[9px] rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* 画面 1: 使用枠状況モニター画面 (コンパクトグリッド表示) */}
        {activeScreen === 'quotas' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-extrabold font-mono text-cyan-500 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                使用枠状況 (5時間枠 / 1週間枠 統合コンパクトビュー)
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                更新: {config.window.refreshRateSec || 1}秒周期
              </span>
            </div>

            {/* コンパクト枠カードグリッド (3列レイアウト) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* 1. WebChat */}
              {webchatPair.shortQ && webchatPair.longQ && (
                <QuotaCard
                  category="WebChat"
                  title="WebChat"
                  quota5h={webchatPair.shortQ}
                  quota1w={webchatPair.longQ}
                  onSimulateConsume={handleSimulateConsume}
                  onResetQuota={handleResetQuota}
                  isLight={isLight}
                />
              )}

              {/* 2. Agent */}
              {agentPair.shortQ && agentPair.longQ && (
                <QuotaCard
                  category="Agent"
                  title="Agent"
                  quota5h={agentPair.shortQ}
                  quota1w={agentPair.longQ}
                  onSimulateConsume={handleSimulateConsume}
                  onResetQuota={handleResetQuota}
                  isLight={isLight}
                />
              )}

              {/* 3. Claude */}
              {claudePair.shortQ && claudePair.longQ && (
                <QuotaCard
                  category="Claude"
                  title="Claude"
                  quota5h={claudePair.shortQ}
                  quota1w={claudePair.longQ}
                  onSimulateConsume={handleSimulateConsume}
                  onResetQuota={handleResetQuota}
                  isLight={isLight}
                />
              )}

              {/* 4. Claude Agent */}
              {claudeAgentPair.shortQ && claudeAgentPair.longQ && (
                <QuotaCard
                  category="Claude Agent"
                  title="Claude Agent"
                  quota5h={claudeAgentPair.shortQ}
                  quota1w={claudeAgentPair.longQ}
                  onSimulateConsume={handleSimulateConsume}
                  onResetQuota={handleResetQuota}
                  isLight={isLight}
                />
              )}

              {/* 5. API */}
              {apiPair.shortQ && apiPair.longQ && (
                <QuotaCard
                  category="API"
                  title="API"
                  quota5h={apiPair.shortQ}
                  quota1w={apiPair.longQ}
                  onSimulateConsume={handleSimulateConsume}
                  onResetQuota={handleResetQuota}
                  isLight={isLight}
                />
              )}
            </div>

            {/* 料金概算サマリーバー */}
            <div className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between transition text-xs font-mono ${
              isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-900/60 border-slate-800 text-slate-300'
            }`}>
              <div className="flex items-center space-x-2">
                <Coins className="w-4 h-4 text-amber-500" />
                <span>
                  概算利用料金: <strong className="text-amber-500">${costAnalytics.totalCostUSD.toFixed(2)}</strong> (¥{costAnalytics.totalCostJPY.toLocaleString()}) • 予算消化率: <strong className={costAnalytics.isBudgetExceeded ? "text-rose-500" : "text-cyan-500"}>{costAnalytics.budgetSpentPercent}%</strong>
                </span>
              </div>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                ※上部タイトルバーのタブからいつでも料金詳細に切り替え可能
              </span>
            </div>
          </div>
        )}

        {/* 画面 2: 利用料金・推移分析画面 (専用フルスクリーン) */}
        {activeScreen === 'cost' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-extrabold font-mono text-cyan-500 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                API利用料金・推移分析ダッシュボード
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                時系列線形回帰 (OLS) & 予測エンジン稼働中
              </span>
            </div>

            {/* 利用料金推移・コスト分析コンポーネント */}
            <CostAnalysis
              costHistory={costHistory}
              modelUsages={modelUsages}
              monthlyBudgetUSD={config.monthlyBudgetUSD}
              jpyRate={config.jpyRate}
              currency={config.currency}
              onToggleCurrency={handleToggleCurrency}
              isLight={isLight}
            />
          </div>
        )}
      </main>

      {/* フッター */}
      <footer className={`border-t py-2 px-4 text-center text-[10px] font-mono select-none ${
        isLight ? 'bg-white border-slate-200 text-slate-500' : 'bg-slate-950 border-slate-800 text-slate-500'
      }`}>
        <p>Gemini Quota & Cost Monitor • Windows Native Optimized Architecture • Rust Core Accelerated</p>
      </footer>

      {/* 設定ダイアログモーダル */}
      {isSettingsOpen && (
        <SettingsModal
          config={config}
          onSaveConfig={handleUpdateConfig}
          onClose={() => setIsSettingsOpen(false)}
          onOpenHelpModal={() => setIsHelpOpen(true)}
          isLight={isLight}
        />
      )}

      {/* ヘルプ & バージョン・使い方モーダル */}
      {isHelpOpen && (
        <HelpModal
          onClose={() => setIsHelpOpen(false)}
          isLight={isLight}
        />
      )}

      {/* 通知履歴ドロワー */}
      {isNotificationsOpen && (
        <NotificationDrawer
          notifications={notifications}
          onClear={() => setNotifications([])}
          onClose={() => setIsNotificationsOpen(false)}
          isLight={isLight}
        />
      )}

      {/* ミニオーバーレイウィジェットモード */}
      {config.window.compactMiniMode && (
        <MiniWidget
          quotas={quotas}
          visibleQuotaIds={config.window.visibleMiniQuotaIds}
          onExpand={() => handleUpdateConfig({ ...config, window: { ...config.window, compactMiniMode: false } })}
          isLight={isLight}
        />
      )}
    </div>
  );
}
