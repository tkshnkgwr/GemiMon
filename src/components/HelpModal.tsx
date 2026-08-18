// UPDATE 2026-08-14: アプリバージョン・詳細な使い方ガイド・Rust高速化エンジン動作仕様を解説するヘルプモーダルコンポーネント。

import React from 'react';
import { X, HelpCircle, Sparkles, Cpu, Clock, ShieldAlert, DollarSign, FileJson, Monitor, CheckCircle2, BookOpen, Layers, Zap } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
  isLight?: boolean;
}

export const APP_VERSION = "v1.3.3 (Rust Accelerated Build)";

export const HelpModal: React.FC<HelpModalProps> = ({ onClose, isLight = false }) => {
  const cardBgClass = isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-slate-950/80 border-slate-800 text-slate-200";
  const badgeBgClass = isLight ? "bg-slate-200 text-slate-700" : "bg-slate-800 text-slate-300";

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`rounded-2xl w-full max-w-2xl h-[620px] max-h-[90vh] flex flex-col shadow-2xl transition-colors border ${
        isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-cyan-500/30 text-slate-200'
      }`}>
        {/* ヘッダー */}
        <div className={`flex-none p-4 border-b flex items-center justify-between rounded-t-2xl ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/80 border-slate-800'
        }`}>
          <div className="flex items-center space-x-2.5">
            <div className={`p-2 rounded-lg border ${
              isLight ? 'bg-cyan-50 border-cyan-200' : 'bg-cyan-500/10 border-cyan-500/30'
            }`}>
              <HelpCircle className={`w-5 h-5 ${isLight ? 'text-cyan-700' : 'text-cyan-400'}`} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className={`text-base font-extrabold font-sans ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  GemiMon ヘルプ & ドキュメント
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-600 border border-amber-500/40 flex items-center gap-1">
                  <Zap className="w-3 h-3" />
                  {APP_VERSION}
                </span>
              </div>
              <span className={`text-xs font-mono block ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                低リソース Windows PC 最適化アプリ (Rust Core / WebAssembly / Tauri 移植仕様)
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition ${
              isLight ? 'hover:bg-slate-200 text-slate-500 hover:text-slate-900' : 'hover:bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* スクロールコンテンツエリア */}
        <div className="flex-1 overflow-y-auto p-5 font-mono text-xs space-y-5">
          {/* 1. バージョン & 設計方針 */}
          <div className={`${cardBgClass} p-4 rounded-xl border space-y-2`}>
            <div className={`flex items-center space-x-2 font-bold font-sans text-sm border-b pb-1.5 ${
              isLight ? 'text-cyan-700 border-slate-200' : 'text-cyan-400 border-slate-800'
            }`}>
              <Sparkles className="w-4 h-4" />
              <span>バージョン情報 & 開発コンセプト</span>
            </div>
            <div className={`grid grid-cols-2 gap-2 pt-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
              <div>
                <span className={`block ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>アプリケーション名:</span>
                <span className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>GemiMon</span>
              </div>
              <div>
                <span className={`block ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>現在のバージョン:</span>
                <span className="font-bold text-amber-600">{APP_VERSION}</span>
              </div>
              <div>
                <span className={`block ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>内部演算エンジン:</span>
                <span className="text-amber-500 font-bold">Rust WASM / crates/gemini_engine</span>
              </div>
              <div>
                <span className={`block ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>設定保存方式:</span>
                <span className="text-green-600 font-bold">LocalStorage & JSON保存</span>
              </div>
            </div>
          </div>

          {/* 2. 主な機能と使い方 */}
          <div className="space-y-3">
            <h3 className={`text-sm font-bold font-sans border-b pb-1 flex items-center gap-1.5 ${
              isLight ? 'text-slate-900 border-slate-200' : 'text-slate-200 border-slate-800'
            }`}>
              <BookOpen className="w-4 h-4 text-cyan-500" />
              <span>主な機能と操作方法</span>
            </h3>

            {/* ガイド項目 1: 枠（クォータ）監視 */}
            <div className={`${cardBgClass} p-3.5 rounded-xl border space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-cyan-600 flex items-center gap-1.5 text-xs font-sans">
                  <Clock className="w-4 h-4 text-cyan-500" />
                  1. 5時間枠・1週間枠（クォータ）追跡
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded ${badgeBgClass}`}>自動計算</span>
              </div>
              <p className={`leading-relaxed text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                WebChat, Agent, Claude, Claude Agent, API の 5 つの枠を管理します。
                各カードには「5時間枠 (またはRPM)」と「1週間枠 (またはRPD)」が統合表示され、リセットまでのカウントダウンがリアルタイム表示されます。
              </p>
              <ul className={`list-disc list-inside text-[11px] space-y-1 pt-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                <li><strong className={isLight ? 'text-slate-900' : 'text-white'}>+1 / +10 ボタン</strong>: 送信回数を模擬テスト追加できます。</li>
                <li><strong className={isLight ? 'text-slate-900' : 'text-white'}>リセット ボタン</strong>: 指定枠の消費数を手動クリアできます。</li>
                <li><strong className={isLight ? 'text-slate-900' : 'text-white'}>ゲージホバー</strong>: おおよその消費トークン換算値（約1万トークン/回）を確認可能。</li>
              </ul>
            </div>

            {/* ガイド項目 2: 利用料金・コスト分析 */}
            <div className={`${cardBgClass} p-3.5 rounded-xl border space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-600 flex items-center gap-1.5 text-xs font-sans">
                  <DollarSign className="w-4 h-4 text-emerald-500" />
                  2. 利用料金推移・予算上限アラート
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded ${badgeBgClass}`}>USD / JPY 換算</span>
              </div>
              <p className={`leading-relaxed text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                Gemini API および各モデルの試算料金をグラフで可視化します。
                USD と JPY（1ドル=155円換算）の表示切替が可能で、設定された月間予算を超えると警告が表示されます。
              </p>
            </div>

            {/* ガイド項目 3: Rust 高速化エンジン */}
            <div className={`${cardBgClass} p-3.5 rounded-xl border border-amber-500/30 space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-600 flex items-center gap-1.5 text-xs font-sans">
                  <Zap className="w-4 h-4 text-amber-500" />
                  3. Rust 高速化演算エンジン (crates/gemini_engine)
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 font-bold font-mono">高速化済</span>
              </div>
              <p className={`leading-relaxed text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                重たい内部計算（ローリングリセット算出・時系列OLS線形回帰による着地予測・トークン換算・UTF-8 BOM付きCSVストリーム出力）を Rust Crate で処理し、JavaScript 実行時と比べて大幅な高速化と省メモリ化を実現しています。
              </p>
            </div>

            {/* ガイド項目 4: 設定のJSON保存・復元 */}
            <div className={`${cardBgClass} p-3.5 rounded-xl border space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-600 flex items-center gap-1.5 text-xs font-sans">
                  <FileJson className="w-4 h-4 text-amber-500" />
                  4. 設定情報のJSONファイル保存・復元
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded ${badgeBgClass}`}>JSON Backup</span>
              </div>
              <p className={`leading-relaxed text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                設定画面の「JSON直接編集」またはフッターの「JSON保存」ボタンを押すことで、すべての設定（クォータ上限、アラート閾値、テーマ設定）を <code className="text-amber-600 font-bold">gemini_monitor_config.json</code> ファイルとしてバックアップ・復元できます。
              </p>
            </div>

            {/* ガイド項目 5: 低負荷・ウィンドウ設定 */}
            <div className={`${cardBgClass} p-3.5 rounded-xl border space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-600 flex items-center gap-1.5 text-xs font-sans">
                  <Monitor className="w-4 h-4 text-purple-500" />
                  5. 常時最前面 & コンパクトミニモード
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded ${badgeBgClass}`}>低CPU負荷</span>
              </div>
              <ul className={`list-disc list-inside text-[11px] space-y-1 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                <li><strong className={isLight ? 'text-slate-900' : 'text-white'}>ピンアイコン 📌</strong>: ウィンドウの常時最前面表示を切り替えます。</li>
                <li><strong className={isLight ? 'text-slate-900' : 'text-white'}>モニターアイコン 🖥️</strong>: 画面下部に小さく常駐するミニウィジェットモードに切替。</li>
              </ul>
            </div>
          </div>
        </div>

        {/* フッター */}
        <div className={`flex-none p-4 border-t rounded-b-2xl flex items-center justify-between ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/80 border-slate-800'
        }`}>
          <div className={`flex items-center space-x-2 text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            <span>動作環境: Windows 10 / 11 対応 (Rust Native Engine)</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition text-xs shadow-lg shadow-cyan-500/20 active:scale-95"
          >
            了解して閉じる
          </button>
        </div>
      </div>
    </div>
  );
};
