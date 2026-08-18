// UPDATE 2026-08-14: Rust Engine連携によるコスト分析コンポーネント。日別料金推移・時系列線形回帰予測・モデル別トークン内訳・予算進捗・USD/JPYリアルタイム表示。

import React, { useState, useMemo } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { DollarSign, TrendingUp, PieChart as PieIcon, Calculator, AlertCircle, Coins, ArrowUpRight, Zap, Sparkles } from 'lucide-react';
import { DailyCostRecord, ModelUsage, CurrencyMode } from '../types';
import { rustEngine } from '../rust/rustEngine';

interface CostAnalysisProps {
  costHistory: DailyCostRecord[];
  modelUsages: ModelUsage[];
  monthlyBudgetUSD: number;
  jpyRate: number;
  currency: CurrencyMode;
  onToggleCurrency: () => void;
  isLight?: boolean;
}

const MODEL_COLORS = ['#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#10b981'];

export const CostAnalysis: React.FC<CostAnalysisProps> = ({
  costHistory,
  modelUsages,
  monthlyBudgetUSD,
  jpyRate,
  currency,
  onToggleCurrency,
  isLight = false,
}) => {
  const [activeTab, setActiveTab] = useState<'trend' | 'models'>('trend');

  // UPDATE 2026-08-14: Rust Engine による高速集計 & OLS 線形回帰分析
  const analytics = useMemo(() => {
    return rustEngine.computeCostAnalytics(
      costHistory || [],
      modelUsages || [],
      monthlyBudgetUSD,
      jpyRate
    );
  }, [costHistory, modelUsages, monthlyBudgetUSD, jpyRate]);

  const safeHistory = costHistory || [];
  const safeUsages = modelUsages || [];

  const totalCostUSD = analytics.totalCostUSD;
  const totalCalls = analytics.totalCalls;
  const totalTokens = analytics.totalTokens;
  const budgetPercent = Math.min(100, Math.round(analytics.budgetSpentPercent));

  // 通貨換算ヘルパー
  const formatCost = (usdVal: number) => {
    const val = usdVal || 0;
    const rate = jpyRate || 155;
    if (currency === 'JPY') {
      const jpy = Math.round(val * rate);
      return `¥${(jpy || 0).toLocaleString()}`;
    }
    return `$${val.toFixed(2)}`;
  };

  // チャート用データの準備
  const chartData = safeHistory.map((item) => ({
    date: item?.date || '',
    cost: currency === 'JPY' ? Math.round((item?.costUSD || 0) * (jpyRate || 155)) : parseFloat((item?.costUSD || 0).toFixed(2)),
    calls: (item?.apiCalls || 0) + (item?.webChatPrompts || 0) + (item?.agentExecutions || 0),
  }));

  const pieData = safeUsages.map((m) => ({
    name: m?.modelName || '',
    value: currency === 'JPY' ? Math.round((m?.estimatedCostUSD || 0) * (jpyRate || 155)) : parseFloat((m?.estimatedCostUSD || 0).toFixed(2)),
    calls: m?.callsCount || 0,
  }));

  return (
    <div className={`rounded-2xl p-5 border shadow-xl transition-colors ${
      isLight ? 'bg-white border-slate-200 text-slate-900 shadow-sm' : 'bg-slate-900/80 border-slate-800 backdrop-blur-md text-white'
    }`}>
      {/* ヘッダー & コントロール */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b pb-3 ${
        isLight ? 'border-slate-200' : 'border-slate-800'
      }`}>
        <div>
          <div className="flex items-center space-x-2">
            <span className={`text-[10px] font-mono uppercase tracking-widest block font-bold ${
              isLight ? 'text-cyan-700' : 'text-cyan-400'
            }`}>
              ANALYTICS & COST PROJECTIONS
            </span>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-500/10 text-amber-500 border border-amber-500/30 flex items-center gap-1">
              <Zap className="w-2.5 h-2.5" />
              Rust Accelerated
            </span>
          </div>
          <h2 className={`text-lg font-black flex items-center gap-2 ${
            isLight ? 'text-slate-900' : 'text-white'
          }`}>
            <TrendingUp className={`w-5 h-5 ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`} />
            API利用料金・推移分析ダッシュボード
          </h2>
        </div>

        {/* 通貨切替 & タブ切替 */}
        <div className="flex items-center space-x-2">
          <div className={`p-1 rounded-lg border flex items-center space-x-1 ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-950 border-slate-800'
          }`}>
            <button
              onClick={() => setActiveTab('trend')}
              className={`px-3 py-1 rounded text-xs font-mono transition ${
                activeTab === 'trend'
                  ? (isLight ? 'bg-cyan-600 text-white font-bold shadow-sm' : 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40')
                  : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200')
              }`}
            >
              料金推移
            </button>
            <button
              onClick={() => setActiveTab('models')}
              className={`px-3 py-1 rounded text-xs font-mono transition ${
                activeTab === 'models'
                  ? (isLight ? 'bg-cyan-600 text-white font-bold shadow-sm' : 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/40')
                  : (isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200')
              }`}
            >
              モデル別内訳
            </button>
          </div>

          <button
            onClick={onToggleCurrency}
            className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg border transition text-xs font-mono active:scale-95 shadow-sm ${
              isLight ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
            }`}
            title="通貨表示切り替え (USD $ / JPY ¥)"
          >
            <Coins className="w-3.5 h-3.5 text-yellow-500" />
            <span>表示: <strong className={isLight ? 'text-cyan-700' : 'text-cyan-400'}>{currency}</strong></span>
          </button>
        </div>
      </div>

      {/* UPDATE 2026-08-14: Rust 時系列線形回帰 & 予測インサイトバナー */}
      <div className={`p-2.5 rounded-xl border mb-4 text-xs font-mono flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 ${
        isLight ? 'bg-cyan-50/70 border-cyan-200 text-cyan-900' : 'bg-cyan-950/30 border-cyan-500/30 text-cyan-300'
      }`}>
        <div className="flex items-center space-x-2">
          <Zap className="w-4 h-4 text-amber-400 flex-shrink-0 animate-pulse" />
          <span>
            <strong>Rust予測:</strong> 月間着地予測 <strong className="underline">{formatCost(analytics.projectedMonthlyTotalUSD)}</strong> (日平均 {formatCost(analytics.dailyAverageUSD)})
          </span>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          {analytics.daysUntilBudgetDepletion ? (
            <span>予算上限まで約 <strong className="text-amber-500">{analytics.daysUntilBudgetDepletion} 日</strong></span>
          ) : (
            <span className="text-emerald-500 font-bold">✓ 予算範囲内で安定推移</span>
          )}
        </div>
      </div>

      {/* サマリーカードグリッド */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        {/* 今月累計コストカード */}
        <div className={`p-3.5 rounded-xl border ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800/80'
        }`}>
          <span className={`text-[10px] font-mono block mb-1 ${isLight ? 'text-slate-500 font-medium' : 'text-slate-400'}`}>
            今月累計概算コスト
          </span>
          <div className="flex items-baseline justify-between">
            <span className={`text-2xl font-black font-mono ${isLight ? 'text-cyan-700' : 'text-cyan-400'}`}>
              {formatCost(totalCostUSD)}
            </span>
            <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
              (1$ = ¥{jpyRate})
            </span>
          </div>
        </div>

        {/* 月間予算進捗カード */}
        <div className={`p-3.5 rounded-xl border ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800/80'
        }`}>
          <div className="flex justify-between items-center mb-1">
            <span className={`text-[10px] font-mono ${isLight ? 'text-slate-500 font-medium' : 'text-slate-400'}`}>
              月間設定予算進捗
            </span>
            <span className={`text-xs font-bold font-mono ${isLight ? 'text-amber-600' : 'text-amber-400'}`}>
              {budgetPercent}%
            </span>
          </div>
          <div className={`text-sm font-bold font-mono mb-1.5 ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>
            {formatCost(totalCostUSD)} / {formatCost(monthlyBudgetUSD)}
          </div>
          <div className={`w-full h-2 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-slate-800'}`}>
            <div
              className={`h-full rounded-full ${
                budgetPercent >= 90 ? 'bg-rose-500' : budgetPercent >= 75 ? 'bg-amber-500' : (isLight ? 'bg-cyan-600' : 'bg-cyan-400')
              }`}
              style={{ width: `${budgetPercent}%` }}
            />
          </div>
        </div>

        {/* リクエスト数 & トークン数カード */}
        <div className={`p-3.5 rounded-xl border ${
          isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-950/70 border-slate-800/80'
        }`}>
          <span className={`text-[10px] font-mono block mb-1 ${isLight ? 'text-slate-500 font-medium' : 'text-slate-400'}`}>
            総リクエスト / 消費トークン
          </span>
          <div className={`text-lg font-extrabold font-mono ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>
            {(totalCalls || 0).toLocaleString()} <span className={`text-xs font-normal ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>回</span>
          </div>
          <span className={`text-xs font-mono block mt-0.5 ${isLight ? 'text-cyan-700 font-bold' : 'text-cyan-400'}`}>
            {(totalTokens / 1000000).toFixed(2)}M Tokens
          </span>
        </div>
      </div>

      {/* メインチャート表示エリア */}
      {activeTab === 'trend' ? (
        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} fontFamily="monospace" />
              <YAxis stroke="#64748b" fontSize={11} fontFamily="monospace" unit={currency === 'JPY' ? '円' : '$'} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  color: '#f8fafc',
                }}
              />
              <Area
                type="monotone"
                dataKey="cost"
                name={`利用費用 (${currency})`}
                stroke="#06b6d4"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#costGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={MODEL_COLORS[index % MODEL_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 font-mono text-xs">
            {modelUsages.map((m, idx) => (
              <div key={m.modelName} className="flex items-center justify-between p-2 rounded bg-slate-950/50 border border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: MODEL_COLORS[idx % MODEL_COLORS.length] }} />
                  <span className="text-slate-200 font-bold">{m.modelName}</span>
                </div>
                <div className="text-right">
                  <span className="text-cyan-400 font-bold block">{formatCost(m.estimatedCostUSD)}</span>
                  <span className="text-[10px] text-slate-500">{m.callsCount} 回呼び出し</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
