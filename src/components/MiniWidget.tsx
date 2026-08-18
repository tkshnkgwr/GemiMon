// UPDATE 2026-08-15: ミニ表示モード（コンパクトオーバーレイ）の表示項目カスタマイズ & ライト/ダークモード対応。

import React from 'react';
import { Maximize2, Sparkles, Bot, Code2, Clock, Layers, AlertCircle } from 'lucide-react';
import { QuotaItem } from '../types';
import { getCountdown } from '../utils/time';
import { GeminiBrandIcon, ClaudeBrandIcon } from './QuotaCard';

interface MiniWidgetProps {
  quotas: QuotaItem[];
  visibleQuotaIds?: string[];
  onExpand: () => void;
  isLight?: boolean;
}

export const MiniWidget: React.FC<MiniWidgetProps> = ({
  quotas,
  visibleQuotaIds = ['webchat_5h', 'agent_5h', 'claude_5h', 'api_rpm'],
  onExpand,
  isLight = false,
}) => {
  // 選択されたIDリストに対応するクォータアイテムを抽出
  const selectedQuotas = visibleQuotaIds
    .map((id) => quotas.find((q) => q.id === id))
    .filter((q): q is QuotaItem => q !== undefined);

  // カテゴリやIDに応じたアイコン取得
  const getCategoryIcon = (category: string, id: string) => {
    if (category === 'WebChat') {
      return <GeminiBrandIcon className="w-3.5 h-3.5" />;
    }
    if (category === 'Agent') {
      return <Bot className={`w-3.5 h-3.5 ${isLight ? 'text-purple-600' : 'text-purple-400'}`} />;
    }
    if (category === 'Claude') {
      return <ClaudeBrandIcon className="w-3.5 h-3.5 text-amber-500" />;
    }
    if (category === 'Claude Agent') {
      return <Bot className={`w-3.5 h-3.5 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />;
    }
    return <Code2 className={`w-3.5 h-3.5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />;
  };

  // ミニ用短縮表示名
  const getShortName = (item: QuotaItem) => {
    const isWeekly = (item.id || '').includes('1w') || (item.windowLabel || '').includes('1週間');
    const isDay = (item.id || '').includes('rpd') || (item.windowLabel || '').includes('1日');
    const suffix = isWeekly ? '1w' : isDay ? 'RPD' : item.id === 'api_rpm' ? 'RPM' : '5h';

    let prefix = item.name.split(' ')[0];
    if (item.category === 'Claude Agent') prefix = 'C-Agent';
    else if (item.category === 'Claude') prefix = 'Claude';
    else if (item.category === 'API') prefix = 'API';

    return `${prefix}(${suffix})`;
  };

  const renderMiniItem = (item: QuotaItem) => {
    const isWeekly = (item.id || '').includes('1w') || (item.windowLabel || '').includes('1週間');
    const safeUsed = item.used ?? 0;
    const safeLimit = item.limit && item.limit > 0 ? item.limit : 1;
    const pct = Math.round((safeUsed / safeLimit) * 100);
    const cd = getCountdown(item.resetAt || new Date().toISOString(), isWeekly);
    const icon = getCategoryIcon(item.category, item.id);
    const shortName = getShortName(item);

    let color = isLight
      ? "text-cyan-800 bg-cyan-50 border-cyan-300"
      : "text-cyan-400 bg-cyan-500/10 border-cyan-500/30";

    if (pct >= 90) {
      color = isLight
        ? "text-rose-800 bg-rose-50 border-rose-300 animate-pulse"
        : "text-rose-400 bg-rose-500/10 border-rose-500/30 animate-pulse";
    } else if (pct >= 75) {
      color = isLight
        ? "text-amber-800 bg-amber-50 border-amber-300"
        : "text-amber-400 bg-amber-500/10 border-amber-500/30";
    }

    return (
      <div key={item.id} className={`flex items-center space-x-2 px-2.5 py-1 rounded-lg border ${color} text-xs font-mono transition-colors shrink-0`}>
        {icon}
        <div>
          <div className="flex items-center space-x-1 font-bold">
            <span className={isLight ? "text-slate-700" : "text-slate-300"}>{shortName}:</span>
            <span className={isLight ? "text-slate-900 font-extrabold" : "text-white"}>{safeUsed}/{safeLimit}</span>
            <span className={`text-[10px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>({pct}%)</span>
          </div>
          <div className={`flex items-center space-x-1 text-[10px] ${isLight ? 'text-slate-600 font-medium' : 'text-slate-400'}`}>
            <Clock className={`w-2.5 h-2.5 ${isLight ? 'text-cyan-600' : 'text-cyan-400'}`} />
            <span className={isLight ? 'text-slate-800 font-semibold' : ''}>{cd.formatted}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`fixed bottom-4 right-4 z-50 rounded-2xl p-2.5 border shadow-2xl backdrop-blur-xl flex items-center space-x-2 select-none transition-colors max-w-[95vw] overflow-x-auto ${
      isLight
        ? 'bg-white/95 border-slate-300 text-slate-900 shadow-slate-400/30'
        : 'bg-slate-950/95 border-cyan-500/40 text-white shadow-cyan-950/50'
    }`}>
      <div className="flex items-center space-x-1.5 pl-1 shrink-0">
        <Sparkles className={`w-4 h-4 ${isLight ? 'text-cyan-600 animate-pulse' : 'text-cyan-400 animate-spin'}`} />
        <span className={`text-xs font-black font-sans tracking-wide hidden sm:inline ${
          isLight ? 'text-cyan-700' : 'text-cyan-300'
        }`}>
          OVERLAY
        </span>
      </div>

      <div className="flex items-center space-x-1.5 overflow-x-auto py-0.5">
        {selectedQuotas.length === 0 ? (
          <div className="flex items-center space-x-1.5 px-3 py-1 text-xs text-slate-500 font-mono">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
            <span>設定画面で表示項目を選択してください</span>
          </div>
        ) : (
          selectedQuotas.map(renderMiniItem)
        )}
      </div>

      <button
        onClick={onExpand}
        className="p-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition active:scale-95 shadow-xs shrink-0"
        title="ダッシュボード全体表示へ拡張"
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
