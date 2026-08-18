// UPDATE 2026-08-15: 通知・アラート履歴ドロワー（ライト/ダークモード完全対応）。

import React from 'react';
import { Bell, X, AlertTriangle, Info, ShieldAlert, Trash2 } from 'lucide-react';
import { NotificationLog } from '../types';

interface NotificationDrawerProps {
  notifications: NotificationLog[];
  onClear: () => void;
  onClose: () => void;
  isLight?: boolean;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  notifications,
  onClear,
  onClose,
  isLight = false,
}) => {
  return (
    <div className={`fixed inset-y-0 right-0 z-50 w-full sm:w-80 border-l shadow-2xl backdrop-blur-xl flex flex-col font-mono text-xs transition-colors ${
      isLight
        ? 'bg-white/95 border-slate-300 text-slate-800'
        : 'bg-slate-950/95 border-slate-800 text-slate-200'
    }`}>
      {/* ヘッダー */}
      <div className={`p-4 border-b flex items-center justify-between ${
        isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/60 border-slate-800'
      }`}>
        <div className="flex items-center space-x-2">
          <Bell className="w-4 h-4 text-cyan-500" />
          <h3 className={`font-extrabold text-sm font-sans ${isLight ? 'text-slate-900' : 'text-white'}`}>
            通知 & アラート履歴
          </h3>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={onClear}
            className={`p-1 rounded transition ${
              isLight ? 'hover:bg-slate-200 text-slate-500 hover:text-rose-600' : 'hover:bg-slate-800 text-slate-400 hover:text-rose-400'
            }`}
            title="通知全削除"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className={`p-1 rounded transition ${
              isLight ? 'hover:bg-slate-200 text-slate-500 hover:text-slate-900' : 'hover:bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 通知ログ一覧 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {notifications.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <Info className={`w-8 h-8 mx-auto mb-2 ${isLight ? 'text-slate-400' : 'text-slate-600'}`} />
            <span>新しい通知はありません</span>
          </div>
        ) : (
          notifications.map((n) => {
            let icon = <Info className="w-4 h-4 text-cyan-500" />;
            let borderColor = isLight ? "border-slate-200" : "border-slate-800";
            let bg = isLight ? "bg-slate-50" : "bg-slate-900/50";

            if (n.level === 'warning') {
              icon = <AlertTriangle className="w-4 h-4 text-amber-500" />;
              borderColor = isLight ? "border-amber-300" : "border-amber-500/30";
              bg = isLight ? "bg-amber-50" : "bg-amber-500/10";
            } else if (n.level === 'critical') {
              icon = <ShieldAlert className="w-4 h-4 text-rose-500" />;
              borderColor = isLight ? "border-rose-300" : "border-rose-500/40";
              bg = isLight ? "bg-rose-50" : "bg-rose-500/10";
            }

            return (
              <div key={n.id} className={`p-3 rounded-lg border ${borderColor} ${bg} space-y-1`}>
                <div className="flex items-center justify-between">
                  <div className={`flex items-center space-x-1.5 font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    {icon}
                    <span>{n.title}</span>
                  </div>
                  <span className="text-[10px] text-slate-500">{n.timestamp}</span>
                </div>
                <p className={`leading-relaxed text-[11px] font-sans pl-5 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                  {n.message}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
