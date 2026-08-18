/**
 * @file notifications.ts
 * @description モバイル通知（Webhook連携）、Web Audio APIによるアラート効果音、ブラウザデスクトップ通知処理。
 * 外部音声ファイル不要の軽量シンセサイザー設計。
 */

/**
 * サーバー経由でモバイル端末（Webhook）へプッシュ通知を送信します。
 *
 * @param webhookUrl - 通知先 Webhook URL (ntfy.sh, Discord, Slack 等)
 * @param title - 通知タイトル
 * @param message - 通知本文
 * @param level - 重要度レベル ('info' | 'warning' | 'critical')
 * @returns 送信結果オブジェクト
 */
export async function sendMobilePushNotification(
  webhookUrl: string,
  title: string,
  message: string,
  level: 'info' | 'warning' | 'critical' = 'info'
): Promise<{ success: boolean; message: string }> {
  if (!webhookUrl || !webhookUrl.trim()) {
    return { success: false, message: "Webhook URLが設定されていません。" };
  }

  try {
    const res = await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ webhookUrl, title, message, level })
    });

    const data = await res.json();
    if (res.ok && data.success) {
      return { success: true, message: "モバイル端末へ通知を送信しました。" };
    } else {
      return { success: false, message: data.message || "通知送信に失敗しました。" };
    }
  } catch (err: any) {
    return { success: false, message: `通信エラー: ${err.message}` };
  }
}

/**
 * Web Audio API を使用して、外部音声ファイル不要の軽量アラート音を再生します。
 *
 * @param level - アラートレベル ('warning' | 'critical')
 */
export function playAudioAlert(level: 'warning' | 'critical' = 'warning') {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = level === 'critical' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(level === 'critical' ? 880 : 587.33, ctx.currentTime); // 周波数設定 (A5 または D5 音階)
    
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (e) {
    console.warn("Audio alert blocked by browser autoplay policy:", e);
  }
}

/**
 * OSネイティブ / ブラウザのデスクトップ通知を発行します。
 *
 * @param title - 通知タイトル
 * @param body - 通知メッセージ本文
 */
export function triggerDesktopNotification(title: string, body: string) {
  if (!("Notification" in window)) return;

  if (Notification.permission === "granted") {
    new Notification(title, { body, icon: "/favicon.ico" });
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then((permission) => {
      if (permission === "granted") {
        new Notification(title, { body, icon: "/favicon.ico" });
      }
    });
  }
}

