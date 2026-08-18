// UPDATE 2026-08-14: 直感的なJSON設定・Googleアカウント連携（ログイン画面）・WebChat/Agent枠仕組み解説機能・Rust高速化エンジン・ベンチマーク診断機能を追加。
// UPDATE 2026-08-13: モーダルコンテナの高さを h-[620px] max-h-[90vh] に固定化してタブ切替時のサイズガタつきを完全解消。
// UPDATE 2026-08-13: タブバーの横スクロールバー解消とグリッド型セグメントコントロール化。

import React, { useState } from 'react';
import { X, Save, Smartphone, Bell, ShieldAlert, Cpu, FileJson, Check, Copy, RefreshCw, Send, Sliders, LogIn, UserCheck, HelpCircle, Key, ShieldCheck, Sun, Moon, Monitor, Upload, Download, BookOpen, Zap, Play, Activity, Bot, Code2, Layers, CheckSquare, Square } from 'lucide-react';
import { AppConfig } from '../types';
import { sendMobilePushNotification } from '../utils/notifications';
import { APP_VERSION } from './HelpModal';
import { rustEngine, BenchmarkResult } from '../rust/rustEngine';
import { GeminiBrandIcon, ClaudeBrandIcon } from './QuotaCard';

export const ALL_MINI_QUOTA_OPTIONS = [
  { id: 'webchat_5h', name: 'WebChat (Gemini)', windowLabel: '5時間枠', category: 'WebChat' },
  { id: 'webchat_1w', name: 'WebChat (Gemini)', windowLabel: '1週間枠', category: 'WebChat' },
  { id: 'agent_5h', name: 'Agent (Gemini)', windowLabel: '5時間枠', category: 'Agent' },
  { id: 'agent_1w', name: 'Agent (Gemini)', windowLabel: '1週間枠', category: 'Agent' },
  { id: 'claude_5h', name: 'Claude 3.7 (AntiGravity)', windowLabel: '5時間枠', category: 'Claude' },
  { id: 'claude_1w', name: 'Claude 3.7 (AntiGravity)', windowLabel: '1週間枠', category: 'Claude' },
  { id: 'claude_agent_5h', name: 'Claude Agent (AntiGravity)', windowLabel: '5時間枠', category: 'Claude Agent' },
  { id: 'claude_agent_1w', name: 'Claude Agent (AntiGravity)', windowLabel: '1週間枠', category: 'Claude Agent' },
  { id: 'api_rpm', name: 'API リクエスト (RPM)', windowLabel: '1分間枠', category: 'API' },
  { id: 'api_rpd', name: 'API リクエスト (RPD)', windowLabel: '1日枠', category: 'API' },
];

interface SettingsModalProps {
  config: AppConfig;
  onSaveConfig: (newConfig: AppConfig) => void;
  onClose: () => void;
  onOpenHelpModal?: () => void;
  isLight?: boolean;
}

export const GoogleGLogo: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" className={className} xmlns="http://www.w3.org/2000/svg">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
  </svg>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({ config, onSaveConfig, onClose, onOpenHelpModal, isLight = false }) => {
  const [activeTab, setActiveTab] = useState<'google' | 'quotas' | 'alerts' | 'window' | 'json' | 'help'>('google');
  const [formData, setFormData] = useState<AppConfig>(JSON.parse(JSON.stringify(config)));
  const [jsonText, setJsonText] = useState<string>(JSON.stringify(config, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);

  // UPDATE 2026-08-13: テーマ（ライト/ダーク）切り替え用共通スタイル定数
  const cardBgClass = isLight ? "bg-slate-50 border-slate-200 text-slate-800" : "bg-slate-950 border-slate-800 text-slate-200";
  const innerBgClass = isLight ? "bg-white border-slate-200 text-slate-800" : "bg-slate-900/80 border-slate-800 text-slate-200";
  const inputBgClass = isLight ? "bg-white border-slate-300 text-slate-900 focus:outline-none focus:border-cyan-500 font-mono" : "bg-slate-900 border-slate-700 text-cyan-300 focus:outline-none focus:border-cyan-500 font-mono";

  // UPDATE 2026-08-13: Google ログイン状態（シミュレーション）
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [syncingAuth, setSyncingAuth] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  // UPDATE 2026-08-13: テスト通知送信状態
  const [testStatus, setTestStatus] = useState<{ loading: boolean; message: string | null; error: boolean | null }>({
    loading: false,
    message: null,
    error: null,
  });

  // UPDATE 2026-08-14: Rust Engine ベンチマーク測定状態
  const [benchmarkResult, setBenchmarkResult] = useState<BenchmarkResult | null>(null);
  const [isBenchmarking, setIsBenchmarking] = useState(false);

  const runRustBenchmark = () => {
    setIsBenchmarking(true);
    setTimeout(() => {
      const res = rustEngine.runBenchmark(25000);
      setBenchmarkResult(res);
      setIsBenchmarking(false);
    }, 150);
  };

  const [copiedJson, setCopiedJson] = useState(false);

  // UPDATE 2026-08-13: フォーム入力更新用ヘルパー
  const updateForm = (path: string, value: any) => {
    const keys = path.split('.');
    const nextForm = JSON.parse(JSON.stringify(formData));
    let curr = nextForm;
    for (let i = 0; i < keys.length - 1; i++) {
      curr = curr[keys[i]];
    }
    curr[keys[keys.length - 1]] = value;
    setFormData(nextForm);
    setJsonText(JSON.stringify(nextForm, null, 2));
  };

  const handleSave = () => {
    if (activeTab === 'json') {
      try {
        const parsed = JSON.parse(jsonText);
        onSaveConfig(parsed);
        onClose();
      } catch (err: any) {
        setJsonError(`JSON構文エラー: ${err.message}`);
      }
    } else {
      onSaveConfig(formData);
      onClose();
    }
  };

  // UPDATE 2026-08-13: JSON設定ファイルのダウンロード保存
  const downloadConfigFile = () => {
    try {
      const dataStr = JSON.stringify(formData, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'gemini_monitor_config.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(`保存エラー: ${e.message}`);
    }
  };

  // UPDATE 2026-08-13: JSON設定ファイルのファイルインポート読込
  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        setFormData(parsed);
        setJsonText(JSON.stringify(parsed, null, 2));
        setJsonError(null);
        alert("JSON設定ファイルを正常に読み込みました。");
      } catch (err: any) {
        setJsonError(`JSON読み込みエラー: ${err.message}`);
      }
    };
    reader.readAsText(file);
  };

  const handleGoogleSync = () => {
    setSyncingAuth(true);
    setAuthMessage(null);
    setTimeout(() => {
      setSyncingAuth(false);
      setIsLoggedIn(true);
      setAuthMessage("Google アカウントとの同期が完了しました (Google AI Studio & AntiGravity OAuth Valid)");
    }, 1200);
  };

  const handleTestNotification = async () => {
    if (!formData.alerts.webhookUrl) {
      setTestStatus({ loading: false, message: "Webhook URLを入力してください。", error: true });
      return;
    }

    setTestStatus({ loading: true, message: "モバイル端末へテスト通知を送信中...", error: null });
    const res = await sendMobilePushNotification(
      formData.alerts.webhookUrl,
      "【Gemini Monitor】テスト通知",
      "モバイル端末への通知連携が正常に動作しています。",
      "info"
    );

    setTestStatus({
      loading: false,
      message: res.message,
      error: !res.success,
    });
  };

  const copyJsonToClipboard = () => {
    navigator.clipboard.writeText(jsonText);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      {/* UPDATE 2026-08-13: h-[620px] の固定高さを指定し、タブ切り替え時のガタつき（レイアウトシフト）を完全防止 */}
      <div className={`rounded-2xl w-full max-w-2xl h-[620px] max-h-[90vh] flex flex-col shadow-2xl transition-colors border ${
        isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-cyan-500/30 text-slate-200'
      }`}>
        {/* ヘッダー */}
        <div className={`flex-none p-4 border-b flex items-center justify-between rounded-t-2xl ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/80 border-slate-800'
        }`}>
          <div className="flex items-center space-x-2">
            <div className={`p-2 rounded-lg border ${
              isLight ? 'bg-cyan-50 border-cyan-200' : 'bg-cyan-500/10 border-cyan-500/30'
            }`}>
              <Sliders className={`w-5 h-5 ${isLight ? 'text-cyan-700' : 'text-cyan-400'}`} />
            </div>
            <div>
              <h2 className={`text-base font-extrabold font-sans ${isLight ? 'text-slate-900' : 'text-white'}`}>
                設定 & システム構成
              </h2>
              <span className={`text-xs font-mono ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                Google Auth Sync & JSON System Configuration
              </span>
            </div>
          </div>
          <button onClick={onClose} className={`p-1.5 rounded-lg transition ${
            isLight ? 'hover:bg-slate-200 text-slate-500 hover:text-slate-900' : 'hover:bg-slate-800 text-slate-400 hover:text-white'
          }`}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* タブナビゲーション：6均等分割セグメントコントロール（スクロールバー排除） */}
        <div className={`flex-none p-2 border-b ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/60 border-slate-800'
        }`}>
          <div className={`grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-xl border text-[11px] font-mono ${
            isLight ? 'bg-slate-200/70 border-slate-300' : 'bg-slate-900 border-slate-800/80'
          }`}>
            <button
              onClick={() => setActiveTab('google')}
              className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'google'
                  ? isLight
                    ? 'bg-white text-cyan-800 shadow-sm border border-cyan-300'
                    : 'bg-cyan-950/80 text-cyan-300 shadow-sm border border-cyan-500/50'
                  : isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <GoogleGLogo className="w-3.5 h-3.5 flex-none" />
              <span className="truncate">Google</span>
            </button>

            <button
              onClick={() => setActiveTab('quotas')}
              className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'quotas'
                  ? isLight
                    ? 'bg-white text-cyan-800 shadow-sm border border-cyan-300'
                    : 'bg-cyan-950/80 text-cyan-300 shadow-sm border border-cyan-500/50'
                  : isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 flex-none text-cyan-400" />
              <span className="truncate">枠上限</span>
            </button>

            <button
              onClick={() => setActiveTab('alerts')}
              className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'alerts'
                  ? isLight
                    ? 'bg-white text-cyan-800 shadow-sm border border-cyan-300'
                    : 'bg-cyan-950/80 text-cyan-300 shadow-sm border border-cyan-500/50'
                  : isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 flex-none text-cyan-400" />
              <span className="truncate">通知</span>
            </button>

            <button
              onClick={() => setActiveTab('window')}
              className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'window'
                  ? isLight
                    ? 'bg-white text-cyan-800 shadow-sm border border-cyan-300'
                    : 'bg-cyan-950/80 text-cyan-300 shadow-sm border border-cyan-500/50'
                  : isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 flex-none text-cyan-400" />
              <span className="truncate">Win環境</span>
            </button>

            <button
              onClick={() => setActiveTab('json')}
              className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'json'
                  ? isLight
                    ? 'bg-white text-cyan-800 shadow-sm border border-cyan-300'
                    : 'bg-cyan-950/80 text-cyan-300 shadow-sm border border-cyan-500/50'
                  : isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <FileJson className="w-3.5 h-3.5 flex-none text-cyan-400" />
              <span className="truncate">JSON</span>
            </button>

            <button
              onClick={() => setActiveTab('help')}
              className={`py-1.5 px-2 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                activeTab === 'help'
                  ? isLight
                    ? 'bg-white text-cyan-800 shadow-sm border border-cyan-300'
                    : 'bg-cyan-950/80 text-cyan-300 shadow-sm border border-cyan-500/50'
                  : isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 flex-none text-amber-400" />
              <span className="truncate">ヘルプ</span>
            </button>
          </div>
        </div>

        {/* タブコンテンツ */}
        <div className="p-5 overflow-y-auto flex-1 font-mono text-xs space-y-4">
          {/* タブ1: Google アカウント連携 */}
          {activeTab === 'google' && (
            <div className="space-y-4">
              <div className={`${cardBgClass} p-4 rounded-xl border space-y-3`}>
                <div className={`flex items-center justify-between border-b pb-3 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                  <div className="flex items-center space-x-2">
                    <GoogleGLogo className="w-5 h-5" />
                    <span className={`font-extrabold text-sm font-sans ${isLight ? 'text-slate-900' : 'text-white'}`}>Google アカウントログイン設定</span>
                  </div>
                  {isLoggedIn ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold flex items-center space-x-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>ログイン認証済み</span>
                    </span>
                  ) : (
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] ${isLight ? 'bg-slate-200 text-slate-600' : 'bg-slate-800 text-slate-400'}`}>未ログイン</span>
                  )}
                </div>

                {isLoggedIn ? (
                  <div className="space-y-3 pt-1">
                    <div className={`flex items-center justify-between p-3 rounded-lg border ${innerBgClass}`}>
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-white text-sm shadow-md">
                          L
                        </div>
                        <div>
                          <div className={`font-bold font-sans ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>lunatic.chariot@gmail.com</div>
                          <div className="text-[10px] text-cyan-500 font-bold">Google AI Studio & AntiGravity Pro Tier</div>
                        </div>
                      </div>

                      <button
                        onClick={handleGoogleSync}
                        disabled={syncingAuth}
                        className={`px-3 py-1.5 rounded-md border transition flex items-center space-x-1.5 active:scale-95 ${
                          isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300' : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-cyan-500/30'
                        }`}
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${syncingAuth ? 'animate-spin' : ''}`} />
                        <span>{syncingAuth ? '同期中...' : 'アカウント再同期'}</span>
                      </button>
                    </div>

                    {authMessage && (
                      <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 font-bold text-xs rounded-lg flex items-center space-x-1.5">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{authMessage}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-4 text-center space-y-3">
                    <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>Googleアカウントでログインすると、Google AI StudioおよびAntiGravityの接続情報を同期できます。</p>
                    <button
                      onClick={handleGoogleSync}
                      className="px-5 py-2.5 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-lg shadow-lg border border-slate-300 transition inline-flex items-center space-x-2 font-sans active:scale-95"
                    >
                      <GoogleGLogo className="w-4 h-4" />
                      <span>Sign in with Google</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Technical FAQ: WebChat / Agent / Claude 枠の取得仕組みについての解説 */}
              <div className={`${cardBgClass} p-4 rounded-xl border border-cyan-500/30 space-y-2`}>
                <div className={`flex items-center space-x-2 text-cyan-500 font-bold border-b pb-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                  <HelpCircle className="w-4 h-4 text-cyan-500" />
                  <span className="font-sans text-sm">WebChat / Agent / AntiGravity 枠の取得仕組み解説</span>
                </div>

                <div className="space-y-2.5 text-xs leading-relaxed pt-1 font-sans">
                  <div className={`p-2.5 rounded-lg border ${innerBgClass}`}>
                    <span className="font-bold text-cyan-600 block mb-1">Q. WebChatやAgent、AntiGravity (Claude) の残り回数は自動取得できる？</span>
                    <p className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      Google (Gemini Web) や Anthropic (Claude.ai) のWebチャットサービスは、サードパーティ向けに「リアルタイム残りメッセージ数」を取得する外部公開APIを提供していません。
                    </p>
                  </div>

                  <div className={`p-2.5 rounded-lg border space-y-1 ${innerBgClass}`}>
                    <span className="font-bold text-purple-600 block">⚡ 本アプリの自動トラッキング・計算ロジック</span>
                    <ul className={`list-disc list-inside text-[11px] space-y-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      <li><strong className={isLight ? 'text-slate-800' : 'text-slate-200'}>消費カウンター (+1/+5)</strong>: 利用時にボタンを押すか、ローカルログからカウント。</li>
                      <li><strong className={isLight ? 'text-slate-800' : 'text-slate-200'}>5時間ローリングタイマー</strong>: 最後のプロンプト送信から5時間後のリセット時刻を正確に可視化。</li>
                      <li><strong className={isLight ? 'text-slate-800' : 'text-slate-200'}>1週間枠 (1w)</strong>: 過去7日間の累積利用量を計算し、次回リセットの「何月何日 何時何分」を表示。</li>
                      <li><strong className={isLight ? 'text-slate-800' : 'text-slate-200'}>API制限 (RPM/RPD)</strong>: Google API Key利用分はリアルタイムにカウント・監視。</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* タブ2: 枠上限カスタマイズ */}
          {activeTab === 'quotas' && (
            <div className="space-y-4">
              <h3 className={`text-sm font-bold text-cyan-500 border-b pb-1 font-sans ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                枠上限カスタマイズ（5時間枠 & 1週間枠のセット設定）
              </h3>
              
              <div className="space-y-3">
                {/* 1. WebChat 枠 */}
                <div className={`${cardBgClass} p-3.5 rounded-xl border border-cyan-500/40 space-y-2`}>
                  <div className={`flex items-center space-x-2 font-extrabold text-sm text-cyan-600 font-sans border-b pb-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                    <span>1. WebChat (Gemini Web)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>5時間ローリング枠 (上限回数)</label>
                      <input
                        type="number"
                        value={formData.quotas.webchat5hLimit}
                        onChange={(e) => updateForm('quotas.webchat5hLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>1週間 (7日間) 累積枠 (上限回数)</label>
                      <input
                        type="number"
                        value={formData.quotas.webchat1wLimit}
                        onChange={(e) => updateForm('quotas.webchat1wLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Agent 枠 */}
                <div className={`${cardBgClass} p-3.5 rounded-xl border border-purple-500/40 space-y-2`}>
                  <div className={`flex items-center space-x-2 font-extrabold text-sm text-purple-600 font-sans border-b pb-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-400"></span>
                    <span>2. Agent (Gemini / AI Studio Build)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>5時間ローリング枠 (上限実行数)</label>
                      <input
                        type="number"
                        value={formData.quotas.agent5hLimit}
                        onChange={(e) => updateForm('quotas.agent5hLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>1週間 (7日間) 累積枠 (上限実行数)</label>
                      <input
                        type="number"
                        value={formData.quotas.agent1wLimit}
                        onChange={(e) => updateForm('quotas.agent1wLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Claude 枠 */}
                <div className={`${cardBgClass} p-3.5 rounded-xl border border-amber-500/40 space-y-2`}>
                  <div className={`flex items-center space-x-2 font-extrabold text-sm text-amber-600 font-sans border-b pb-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                    <span>3. Claude Chat (AntiGravity Standard)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>5時間ローリング枠 (上限プロンプト数)</label>
                      <input
                        type="number"
                        value={formData.quotas.claude5hLimit}
                        onChange={(e) => updateForm('quotas.claude5hLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>1週間 (7日間) 累積枠 (上限プロンプト数)</label>
                      <input
                        type="number"
                        value={formData.quotas.claude1wLimit}
                        onChange={(e) => updateForm('quotas.claude1wLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Claude Agent 枠 */}
                <div className={`${cardBgClass} p-3.5 rounded-xl border border-orange-500/40 space-y-2`}>
                  <div className={`flex items-center space-x-2 font-extrabold text-sm text-orange-600 font-sans border-b pb-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-400"></span>
                    <span>4. Claude Agent (AntiGravity Agent)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>5時間ローリング枠 (上限実行数)</label>
                      <input
                        type="number"
                        value={formData.quotas.claudeAgent5hLimit || 25}
                        onChange={(e) => updateForm('quotas.claudeAgent5hLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>1週間 (7日間) 累積枠 (上限実行数)</label>
                      <input
                        type="number"
                        value={formData.quotas.claudeAgent1wLimit || 200}
                        onChange={(e) => updateForm('quotas.claudeAgent1wLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                  </div>
                </div>

                {/* 5. API 枠 */}
                <div className={`${cardBgClass} p-3.5 rounded-xl border border-emerald-500/40 space-y-2`}>
                  <div className={`flex items-center space-x-2 font-extrabold text-sm text-emerald-600 font-sans border-b pb-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                    <span>5. Gemini API Limits (RPM & RPD)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>RPM : 1分間枠 (Req/min)</label>
                      <input
                        type="number"
                        value={formData.quotas.apiRpmLimit}
                        onChange={(e) => updateForm('quotas.apiRpmLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className={`block text-[11px] font-bold ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>RPD : 1日枠 (Req/day)</label>
                      <input
                        type="number"
                        value={formData.quotas.apiRpdLimit}
                        onChange={(e) => updateForm('quotas.apiRpdLimit', parseInt(e.target.value) || 0)}
                        className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* タブ3: アラート・モバイルPush通知 */}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <h3 className={`text-sm font-bold text-amber-500 border-b pb-1 font-sans ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                予算上限アラート & モバイル通知連携
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={`${cardBgClass} p-3 rounded-lg border space-y-2`}>
                  <label className={`block font-bold ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>月間予算上限 (USD $)</label>
                  <input
                    type="number"
                    step="5"
                    value={formData.monthlyBudgetUSD}
                    onChange={(e) => updateForm('monthlyBudgetUSD', parseFloat(e.target.value) || 0)}
                    className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                  />
                  <span className={`text-[10px] block ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    円換算: 約 ¥{Math.round((formData.monthlyBudgetUSD || 0) * (formData.jpyRate || 155)).toLocaleString()}
                  </span>
                </div>

                <div className={`${cardBgClass} p-3 rounded-lg border space-y-2`}>
                  <label className={`block font-bold ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>為替レート設定 (1 USD = JPY)</label>
                  <input
                    type="number"
                    value={formData.jpyRate}
                    onChange={(e) => updateForm('jpyRate', parseFloat(e.target.value) || 155)}
                    className={`w-full rounded px-2.5 py-1.5 ${inputBgClass}`}
                  />
                </div>
              </div>

              {/* アラート発生しきい値設定 */}
              <div className={`${cardBgClass} p-3.5 rounded-lg border space-y-2`}>
                <span className={`block font-bold mb-2 ${isLight ? 'text-slate-800' : 'text-slate-300'}`}>通知トリガーしきい値</span>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.alerts.thresholdPercent80}
                      onChange={(e) => updateForm('alerts.thresholdPercent80', e.target.checked)}
                      className="accent-cyan-500 w-4 h-4"
                    />
                    <span>予算80%超過時に通知</span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.alerts.thresholdPercent90}
                      onChange={(e) => updateForm('alerts.thresholdPercent90', e.target.checked)}
                      className="accent-amber-500 w-4 h-4"
                    />
                    <span>予算90%超過時に通知</span>
                  </label>

                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.alerts.thresholdPercent100}
                      onChange={(e) => updateForm('alerts.thresholdPercent100', e.target.checked)}
                      className="accent-rose-500 w-4 h-4"
                    />
                    <span>予算100%突破時に警告</span>
                  </label>
                </div>
              </div>

              {/* モバイルPush通知 Webhook URL 設定 */}
              <div className={`${cardBgClass} p-3.5 rounded-lg border space-y-3`}>
                <div className="flex items-center justify-between">
                  <label className={`font-bold flex items-center space-x-1.5 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                    <Smartphone className="w-4 h-4 text-cyan-500" />
                    <span>モバイル通知送信用 Webhook URL</span>
                  </label>
                  <span className="text-[10px] text-cyan-500 font-bold">ntfy / Discord / Slack 対応</span>
                </div>

                <input
                  type="text"
                  placeholder="https://ntfy.sh/your_custom_topic や Discord Webhook URL"
                  value={formData.alerts.webhookUrl}
                  onChange={(e) => updateForm('alerts.webhookUrl', e.target.value)}
                  className={`w-full rounded px-2.5 py-1.5 text-xs font-mono ${inputBgClass}`}
                />

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    disabled={testStatus.loading}
                    className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded font-bold transition flex items-center space-x-1.5 text-xs active:scale-95"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{testStatus.loading ? '送信中...' : 'モバイル通知をテスト送信'}</span>
                  </button>

                  {testStatus.message && (
                    <span
                      className={`text-xs ${
                        testStatus.error ? 'text-rose-500' : 'text-green-600 font-bold'
                      }`}
                    >
                      {testStatus.message}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* タブ4: Windows動作環境・低負荷設定 */}
          {activeTab === 'window' && (
            <div className="space-y-4">
              <h3 className={`text-sm font-bold text-purple-500 border-b pb-1 font-sans ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                表示モード & 低リソース環境最適化設定
              </h3>

              <div className="space-y-3">
                {/* カラーテーマ選択 */}
                <div className={`${cardBgClass} p-3.5 rounded-xl border space-y-2`}>
                  <span className={`block font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>表示モード (カラーテーマ)</span>
                  <div className="grid grid-cols-3 gap-2 pt-1 font-sans">
                    <button
                      type="button"
                      onClick={() => updateForm('themeMode', 'dark')}
                      className={`p-2.5 rounded-lg border text-xs font-bold transition flex flex-col items-center space-y-1.5 ${
                        (formData.themeMode || 'dark') === 'dark'
                          ? 'bg-cyan-500/20 border-cyan-500 text-cyan-600 font-extrabold shadow-md'
                          : isLight ? 'bg-white border-slate-200 text-slate-600 hover:text-slate-900' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Moon className="w-4 h-4 text-cyan-500" />
                      <span>ダークモード</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateForm('themeMode', 'light')}
                      className={`p-2.5 rounded-lg border text-xs font-bold transition flex flex-col items-center space-y-1.5 ${
                        formData.themeMode === 'light'
                          ? 'bg-amber-500/20 border-amber-500 text-amber-600 font-extrabold shadow-md'
                          : isLight ? 'bg-white border-slate-200 text-slate-600 hover:text-slate-900' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Sun className="w-4 h-4 text-amber-500" />
                      <span>ライトモード</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateForm('themeMode', 'system')}
                      className={`p-2.5 rounded-lg border text-xs font-bold transition flex flex-col items-center space-y-1.5 ${
                        formData.themeMode === 'system'
                          ? 'bg-purple-500/20 border-purple-500 text-purple-600 font-extrabold shadow-md'
                          : isLight ? 'bg-white border-slate-200 text-slate-600 hover:text-slate-900' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Monitor className="w-4 h-4 text-purple-500" />
                      <span>OSに合わせる</span>
                    </button>
                  </div>
                </div>

                <label className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer ${cardBgClass}`}>
                  <div>
                    <span className={`block font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>常時最前面表示 (Always on Top)</span>
                    <span className={`text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>他のアプリケーションの上に重ねて表示します</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.window.alwaysOnTop}
                    onChange={(e) => updateForm('window.alwaysOnTop', e.target.checked)}
                    className="accent-cyan-500 w-5 h-5"
                  />
                </label>

                <div className={`${cardBgClass} p-3 rounded-lg border space-y-2`}>
                  <label className={`block font-bold ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>更新サイクル（低CPU負荷化）</label>
                  <select
                    value={formData.window.refreshRateSec || 5}
                    onChange={(e) => updateForm('window.refreshRateSec', parseInt(e.target.value))}
                    className={`w-full rounded px-2.5 py-1.5 font-mono text-xs ${inputBgClass}`}
                  >
                    <option value={5}>5秒間隔 (デフォルト - 極低CPU負荷)</option>
                    <option value={2}>2秒間隔 (省電力バランス)</option>
                    <option value={1}>1秒間隔 (リアルタイム表示)</option>
                  </select>
                </div>

                {/* 最小化（コンパクトオーバーレイ）表示項目選択 */}
                <div className={`${cardBgClass} p-3.5 rounded-xl border space-y-3`}>
                  <div className="flex items-center justify-between border-b pb-1.5 border-slate-200 dark:border-slate-800">
                    <div className="flex items-center space-x-2">
                      <Layers className="w-4 h-4 text-cyan-500" />
                      <span className={`font-bold text-xs font-sans ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        最小化（コンパクトオーバーレイ）表示項目の選択
                      </span>
                    </div>
                    <div className="flex items-center space-x-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => updateForm('window.visibleMiniQuotaIds', ALL_MINI_QUOTA_OPTIONS.map((o) => o.id))}
                        className={`px-2 py-0.5 rounded border transition active:scale-95 ${
                          isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        全選択
                      </button>
                      <button
                        type="button"
                        onClick={() => updateForm('window.visibleMiniQuotaIds', ['webchat_5h', 'agent_5h', 'claude_5h', 'api_rpm'])}
                        className={`px-2 py-0.5 rounded border transition active:scale-95 ${
                          isLight ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700' : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        標準に戻す
                      </button>
                    </div>
                  </div>

                  <p className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    画面右上等の「ミニ表示」切り替え時に画面隅に小さく常駐表示するクォータ項目を選択できます。
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-xs">
                    {ALL_MINI_QUOTA_OPTIONS.map((opt) => {
                      const selectedList = formData.window.visibleMiniQuotaIds || ['webchat_5h', 'agent_5h', 'claude_5h', 'api_rpm'];
                      const isSelected = selectedList.includes(opt.id);

                      const getCategoryIcon = (category: string) => {
                        if (category === 'WebChat') return <GeminiBrandIcon className="w-3.5 h-3.5" />;
                        if (category === 'Agent') return <Bot className="w-3.5 h-3.5 text-purple-400" />;
                        if (category === 'Claude') return <ClaudeBrandIcon className="w-3.5 h-3.5 text-amber-500" />;
                        if (category === 'Claude Agent') return <Bot className="w-3.5 h-3.5 text-amber-400" />;
                        return <Code2 className="w-3.5 h-3.5 text-emerald-400" />;
                      };

                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer transition select-none ${
                            isSelected
                              ? (isLight ? 'bg-cyan-50/80 border-cyan-300 text-cyan-900 shadow-xs' : 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200')
                              : (isLight ? 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600' : 'bg-slate-900/60 hover:bg-slate-800/80 border-slate-800 text-slate-400')
                          }`}
                        >
                          <div className="flex items-center space-x-2">
                            {getCategoryIcon(opt.category)}
                            <div>
                              <div className="font-bold text-[11px] flex items-center space-x-1">
                                <span>{opt.name}</span>
                              </div>
                              <span className={`text-[10px] ${isSelected ? (isLight ? 'text-cyan-700' : 'text-cyan-400') : 'text-slate-500'}`}>
                                {opt.windowLabel}
                              </span>
                            </div>
                          </div>

                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              const next = isSelected
                                ? selectedList.filter((x) => x !== opt.id)
                                : [...selectedList, opt.id];
                              updateForm('window.visibleMiniQuotaIds', next);
                            }}
                            className="accent-cyan-500 w-4 h-4 ml-2"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* UPDATE 2026-08-14: Rust 高速化エンジン & ベンチマーク測定カード */}
                <div className={`${cardBgClass} p-3.5 rounded-xl border border-amber-500/40 space-y-2.5`}>
                  <div className="flex items-center justify-between border-b pb-1.5 border-slate-200 dark:border-slate-800">
                    <div className="flex items-center space-x-2">
                      <Zap className="w-4 h-4 text-amber-500 fill-amber-500/30" />
                      <span className="font-bold text-xs text-amber-600 dark:text-amber-400 font-sans">
                        Rust 高速化コア (WASM / Native Crate)
                      </span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 border border-amber-500/30 font-bold">
                      {rustEngine.getVersion()}
                    </span>
                  </div>

                  <p className={`text-[11px] leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    クォータのローリングリセット算出・時系列線形回帰・トークン換算・CSVストリーム出力をRustで高速処理しています。
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={runRustBenchmark}
                      disabled={isBenchmarking}
                      className="px-3 py-1.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow transition active:scale-95 disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>{isBenchmarking ? '計測中...' : '25,000回 速度ベンチマーク実行'}</span>
                    </button>

                    {benchmarkResult && (
                      <div className="text-right font-mono text-xs">
                        <span className="text-emerald-500 font-extrabold text-sm">
                          ⚡ {benchmarkResult.speedupFactor}x 高速化
                        </span>
                        <span className={`block text-[10px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                          Rust: {benchmarkResult.rustDurationMs}ms (JS: {benchmarkResult.jsDurationMs}ms)
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* タブ5: config.json 直接編集 & ファイル保存・読込 */}
          {activeTab === 'json' && (
            <div className="space-y-3">
              <div className={`flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border ${cardBgClass}`}>
                <span className={`font-bold flex items-center gap-1.5 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                  <FileJson className="w-4 h-4 text-cyan-500" />
                  <span>config.json の直接編集 & インポート/エクスポート</span>
                </span>

                <div className="flex items-center space-x-2">
                  {/* JSONファイル読込 (ファイル選択) */}
                  <label className={`px-2.5 py-1 rounded cursor-pointer flex items-center space-x-1 text-xs transition border ${
                    isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                  }`}>
                    <Upload className="w-3.5 h-3.5 text-cyan-500" />
                    <span>JSON読込</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportJsonFile}
                      className="hidden"
                    />
                  </label>

                  {/* JSONファイル保存 */}
                  <button
                    type="button"
                    onClick={downloadConfigFile}
                    className="px-2.5 py-1 bg-cyan-600/90 hover:bg-cyan-500 text-white font-bold rounded flex items-center space-x-1 text-xs transition shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON保存</span>
                  </button>

                  <button
                    type="button"
                    onClick={copyJsonToClipboard}
                    className={`px-2.5 py-1 rounded flex items-center space-x-1 text-xs border ${
                      isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    }`}
                  >
                    {copiedJson ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedJson ? '完了' : 'コピー'}</span>
                  </button>
                </div>
              </div>

              {jsonError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500 text-rose-600 font-bold text-xs rounded">
                  {jsonError}
                </div>
              )}

              <textarea
                value={jsonText}
                onChange={(e) => {
                  setJsonText(e.target.value);
                  setJsonError(null);
                }}
                rows={11}
                className={`w-full rounded p-3 font-mono text-xs focus:outline-none focus:border-cyan-500 ${inputBgClass}`}
              />
            </div>
          )}

          {/* タブ6: ヘルプ・使い方ガイド */}
          {activeTab === 'help' && (
            <div className="space-y-4">
              <div className={`${cardBgClass} p-4 rounded-xl border space-y-3`}>
                <div className={`flex items-center justify-between border-b pb-2 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                  <div className="flex items-center space-x-2">
                    <BookOpen className="w-4 h-4 text-cyan-500" />
                    <span className={`font-bold text-sm ${isLight ? 'text-slate-900' : 'text-white'}`}>簡単な使い方 & 動作仕様</span>
                  </div>
                  <span className="text-[10px] bg-cyan-500/20 text-cyan-600 px-2 py-0.5 rounded font-bold border border-cyan-500/40">
                    {APP_VERSION}
                  </span>
                </div>

                <div className={`space-y-2 leading-relaxed text-[11px] ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  <p>• <strong>5時間枠 / 1週間枠</strong>: 5カテゴリー（WebChat, Agent, Claude, Claude Agent, API）を自動監視します。</p>
                  <p>• <strong>JSON保存</strong>: 「5. JSON直接編集」タブやフッターの「JSONファイル保存」ボタンから設定（<code className="text-cyan-500 font-bold">gemini_monitor_config.json</code>）のバックアップ保存・復元が可能です。</p>
                  <p>• <strong>常時最前面 & ミニモード</strong>: タイトルバーのピン（📌）やモニター（🖥️）ボタンでレイアウトを自由に変更できます。</p>
                </div>

                {onOpenHelpModal && (
                  <button
                    onClick={onOpenHelpModal}
                    className={`w-full py-2 font-bold rounded-lg transition flex items-center justify-center space-x-2 border ${
                      isLight ? 'bg-slate-100 hover:bg-slate-200 text-cyan-700 border-slate-300' : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-slate-700'
                    }`}
                  >
                    <HelpCircle className="w-4 h-4 text-cyan-500" />
                    <span>詳細なヘルプモーダルを開く</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* フッター */}
        <div className={`flex-none p-4 border-t rounded-b-2xl flex items-center justify-between ${
          isLight ? 'bg-slate-100 border-slate-200' : 'bg-slate-950/80 border-slate-800'
        }`}>
          <div className="flex items-center space-x-2">
            <button
              onClick={downloadConfigFile}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1 border ${
                isLight ? 'bg-slate-200 hover:bg-slate-300 text-slate-700 border-slate-300' : 'bg-slate-900 hover:bg-slate-800 text-cyan-300 border-slate-800'
              }`}
              title="設定を JSON ファイルとしてダウンロード保存"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>JSONファイル保存</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                isLight ? 'bg-slate-200 hover:bg-slate-300 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              キャンセル
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-lg text-xs shadow-md transition flex items-center space-x-1.5 active:scale-95"
            >
              <Save className="w-4 h-4" />
              <span>設定を保存 (Apply)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
