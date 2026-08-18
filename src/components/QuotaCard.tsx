// UPDATE 2026-08-14: 使用枠カードのコンパクト化。余白・高さを最適化し、5カテゴリが1画面にすっきり収まるスリムデザインに改修。

import React from 'react';
import { Clock, AlertTriangle, CheckCircle2, RotateCcw, Zap, Bot, MessageSquare, Code2 } from 'lucide-react';
import { QuotaItem } from '../types';
import { getCountdown } from '../utils/time';

// ブランドSVGアイコン定義
export const GeminiBrandIcon: React.FC<{ className?: string }> = ({ className = "w-3.5 h-3.5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path
      d="M12 2C12 7.52285 7.52285 12 2 12C7.52285 12 12 16.4771 12 22C12 16.4771 16.4771 12 22 12C16.4771 12 12 7.52285 12 2Z"
      className="fill-cyan-400"
    />
  </svg>
);

export const ClaudeBrandIcon: React.FC<{ className?: string }> = ({ className = "w-3.5 h-3.5" }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M17.41 12.56L18.8 17.1L14.36 15.48L12.87 20L11.38 15.48L6.94 17.1L8.33 12.56L4.01 10.57L8.69 9.61L8.32 4.88L12.18 7.73L16.03 4.88L15.67 9.61L20.34 10.57L17.41 12.56Z" className="fill-amber-400" />
  </svg>
);

interface GroupedQuotaCardProps {
  category: 'WebChat' | 'Agent' | 'Claude' | 'Claude Agent' | 'API';
  title: string;
  quota5h: QuotaItem;  // 5時間枠 (または RPM)
  quota1w: QuotaItem;  // 1週間枠 (または RPD)
  onSimulateConsume: (id: string, amount: number) => void;
  onResetQuota: (id: string) => void;
  isLight?: boolean;
}

export const QuotaCard: React.FC<GroupedQuotaCardProps> = ({
  category,
  title,
  quota5h,
  quota1w,
  onSimulateConsume,
  onResetQuota,
  isLight = false,
}) => {
  // カテゴリーアイコン判定
  const getCategoryIcon = () => {
    switch (category) {
      case 'WebChat':
        return (
          <div className="flex items-center space-x-1">
            <GeminiBrandIcon className="w-3.5 h-3.5" />
            <MessageSquare className="w-3 h-3 text-cyan-400" />
          </div>
        );
      case 'Agent':
        return (
          <div className="flex items-center space-x-1">
            <GeminiBrandIcon className="w-3.5 h-3.5" />
            <Bot className="w-3 h-3 text-purple-400" />
          </div>
        );
      case 'Claude':
        return <ClaudeBrandIcon className="w-3.5 h-3.5 text-amber-400" />;
      case 'Claude Agent':
        return (
          <div className="flex items-center space-x-1">
            <ClaudeBrandIcon className="w-3.5 h-3.5 text-amber-400" />
            <Bot className="w-3 h-3 text-orange-400" />
          </div>
        );
      case 'API':
      default:
        return <Code2 className="w-3.5 h-3.5 text-emerald-400" />;
    }
  };

  // 各ゲージサブ行（5時間枠 / 1週間枠）の描画 - コンパクト設計
  const renderGaugeSubRow = (quota: QuotaItem, badgeLabel: string, isWeekly: boolean) => {
    if (!quota) return null;

    const safeUsed = quota.used ?? 0;
    const safeLimit = quota.limit && quota.limit > 0 ? quota.limit : 1;
    const percentage = Math.min(100, Math.round((safeUsed / safeLimit) * 100));
    const countdown = getCountdown(quota.resetAt || new Date().toISOString(), isWeekly);

    // カテゴリーに応じたトークン推計
    let tokensPerUnit = 10000;
    let unitName = "回";
    if (category === 'WebChat') {
      tokensPerUnit = 10000;
      unitName = "msg";
    } else if (category === 'Agent') {
      tokensPerUnit = 80000;
      unitName = "run";
    } else if (category === 'Claude') {
      tokensPerUnit = 15000;
      unitName = "prompt";
    } else if (category === 'Claude Agent') {
      tokensPerUnit = 90000;
      unitName = "run";
    } else if (category === 'API') {
      tokensPerUnit = 4000;
      unitName = "req";
    }

    const usedTokens = safeUsed * tokensPerUnit;
    const limitTokens = safeLimit * tokensPerUnit;
    const formattedUsedTokens = (usedTokens ?? 0).toLocaleString();
    const formattedLimitTokens = (limitTokens ?? 0).toLocaleString();

    // ステータスレベルに応じたカラー設定
    let statusColor = "from-cyan-500 to-blue-600";
    let textColor = isLight ? "text-cyan-700" : "text-cyan-300";
    let badgeBg = isLight ? "bg-cyan-100 border-cyan-300 text-cyan-800" : "bg-cyan-500/15 border-cyan-500/30 text-cyan-300";

    if (percentage >= 90) {
      statusColor = "from-rose-500 to-red-600";
      textColor = isLight ? "text-rose-700" : "text-rose-400";
      badgeBg = isLight ? "bg-rose-100 border-rose-300 text-rose-800 animate-pulse" : "bg-rose-500/20 border-rose-500/40 text-rose-300 animate-pulse";
    } else if (percentage >= 75) {
      statusColor = "from-amber-400 to-yellow-600";
      textColor = isLight ? "text-amber-700" : "text-amber-400";
      badgeBg = isLight ? "bg-amber-100 border-amber-300 text-amber-800" : "bg-amber-500/20 border-amber-500/40 text-amber-300";
    }

    return (
      <div
        className={`group/gauge relative px-2.5 py-2 rounded-lg border space-y-1.5 transition-colors ${
          isLight
            ? "bg-slate-50/80 border-slate-200 hover:border-cyan-500"
            : "bg-slate-950/60 border-slate-800/80 hover:border-cyan-500/50"
        }`}
      >
        {/* ホバー時トークン換算ツールチップ */}
        <div className={`pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover/gauge:opacity-100 transition-all duration-200 border px-2 py-0.5 rounded shadow-xl z-30 whitespace-nowrap text-[10px] font-mono font-bold flex items-center space-x-1.5 ${
          isLight
            ? "bg-white border-slate-300 text-slate-800 shadow-md"
            : "bg-slate-900 border-cyan-400/80 text-cyan-300 shadow-xl"
        }`}>
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
          <span>{formattedUsedTokens} / {formattedLimitTokens} Tokens (~{(tokensPerUnit / 1000).toFixed(0)}k/{unitName})</span>
        </div>

        {/* サブヘッダー: 枠ラベル, カウンター, パーセンテージ */}
        <div className="flex items-center justify-between font-mono text-[11px]">
          <div className="flex items-center space-x-1.5">
            <span className={`px-1.5 py-0.2 rounded text-[10px] font-black border ${badgeBg}`}>
              {badgeLabel}
            </span>
            <span className={`text-[11px] font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              {safeUsed.toLocaleString()} / {safeLimit.toLocaleString()} {quota.unit || ''}
            </span>
          </div>

          <span className={`text-xs font-black tracking-tight ${textColor}`}>
            {percentage}%
          </span>
        </div>

        {/* プログレスバー (スリム 6px) */}
        <div className={`w-full h-1.5 rounded-full overflow-hidden border relative cursor-help ${
          isLight ? 'bg-slate-200/80 border-slate-300' : 'bg-slate-900 border-slate-800/80'
        }`}>
          <div
            className={`h-full rounded-full bg-gradient-to-r ${statusColor} transition-all duration-500`}
            style={{ width: `${percentage}%` }}
          />
        </div>

        {/* フッター: タイマー & 模擬操作 */}
        <div className="flex items-center justify-between text-[10px] font-mono pt-0.5">
          {/* カウントダウン */}
          <div className={`flex items-center space-x-1 px-1.5 py-0.5 rounded border ${
            isLight ? 'bg-slate-100/90 text-slate-700 border-slate-200' : 'bg-slate-900/80 text-slate-300 border-slate-800'
          }`}>
            <Clock className={`w-2.5 h-2.5 ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`} />
            <span className={`font-bold ${
              countdown.isExpired
                ? (isLight ? 'text-green-700' : 'text-green-400')
                : (isLight ? 'text-cyan-700 font-extrabold' : 'text-cyan-300')
            }`}>
              {countdown.formatted}
            </span>
          </div>

          {/* 模擬操作ボタン */}
          <div className="flex items-center space-x-1">
            <button
              onClick={() => onSimulateConsume(quota.id, 1)}
              className={`px-1.5 py-0.5 rounded border transition active:scale-95 text-[9px] font-mono flex items-center space-x-0.5 ${
                isLight
                  ? 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-xs'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="模擬消費 +1"
            >
              <Zap className="w-2 h-2 text-yellow-500" />
              <span>+1</span>
            </button>
            <button
              onClick={() => onSimulateConsume(quota.id, 5)}
              className={`px-1.5 py-0.5 rounded border transition active:scale-95 text-[9px] font-mono ${
                isLight
                  ? 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-xs'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="模擬消費 +5"
            >
              +5
            </button>
            <button
              onClick={() => onResetQuota(quota.id)}
              className={`p-0.5 rounded transition ${
                isLight
                  ? 'hover:bg-slate-200 text-slate-500 hover:text-cyan-700'
                  : 'hover:bg-slate-800 text-slate-400 hover:text-cyan-400'
              }`}
              title="枠リセット"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  // 全体ステータス判定
  const used5h = quota5h?.used ?? 0;
  const limit5h = quota5h?.limit && quota5h.limit > 0 ? quota5h.limit : 1;
  const pct5h = Math.min(100, Math.round((used5h / limit5h) * 100));

  const used1w = quota1w?.used ?? 0;
  const limit1w = quota1w?.limit && quota1w.limit > 0 ? quota1w.limit : 1;
  const pct1w = Math.min(100, Math.round((used1w / limit1w) * 100));

  const maxPct = Math.max(pct5h, pct1w);

  let cardBorder = isLight ? "border-slate-200/90 hover:border-cyan-500" : "border-slate-800 hover:border-cyan-500/50";
  let statusBadge = isLight ? "bg-cyan-100 text-cyan-800 border-cyan-300" : "bg-cyan-500/10 text-cyan-400 border-cyan-500/30";
  let statusText = "正常";

  if (maxPct >= 90) {
    cardBorder = isLight ? "border-rose-300 shadow-rose-100/50" : "border-rose-500/50 shadow-rose-950/30";
    statusBadge = isLight ? "bg-rose-100 text-rose-800 border-rose-300 animate-pulse" : "bg-rose-500/20 text-rose-300 border-rose-500/50 animate-pulse";
    statusText = "上限寸前";
  } else if (maxPct >= 75) {
    cardBorder = isLight ? "border-amber-300 shadow-amber-100/50" : "border-amber-500/40 shadow-amber-950/30";
    statusBadge = isLight ? "bg-amber-100 text-amber-800 border-amber-300" : "bg-amber-500/20 text-amber-300 border-amber-500/40";
    statusText = "注意";
  }

  const isApi = category === 'API';
  const labelShort = isApi ? "RPM" : "5h";
  const labelLong = isApi ? "RPD" : "1w";

  return (
    <div className={`relative rounded-xl p-3 border shadow-md flex flex-col justify-between transition-all space-y-2 ${
      isLight ? 'bg-white text-slate-900' : 'bg-slate-900/90 backdrop-blur-md text-white'
    } ${cardBorder}`}>
      {/* カードヘッダー: コンパクト */}
      <div className={`flex items-center justify-between pb-1.5 border-b ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
        <div className="flex items-center space-x-2">
          <div className={`p-1.5 rounded-lg border ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-800/80 border-slate-700'
          }`}>
            {getCategoryIcon()}
          </div>
          <h3 className={`font-bold text-sm font-sans tracking-wide ${
            isLight ? 'text-slate-900' : 'text-white'
          }`}>
            {title}
          </h3>
        </div>

        <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border ${statusBadge} flex items-center space-x-1`}>
          {maxPct >= 90 ? <AlertTriangle className="w-2.5 h-2.5" /> : <CheckCircle2 className="w-2.5 h-2.5" />}
          <span>{statusText}</span>
        </div>
      </div>

      {/* サブゲージコンテナ: 5時間枠 & 1週間枠 */}
      <div className="space-y-1.5">
        {renderGaugeSubRow(quota5h, labelShort, false)}
        {renderGaugeSubRow(quota1w, labelLong, true)}
      </div>
    </div>
  );
};
