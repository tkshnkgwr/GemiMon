/**
 * @file time.ts
 * @description 1秒間隔更新タイマーおよびカウントダウンフォーマット計算用ユーティリティモジュール。
 * Rust (egui/Tauri) 移植時にも同様の論理構造で移植可能。
 */

/**
 * リセットタイマー計算結果を表すインターフェース
 */
export interface TimeDiff {
  /** 残り時間（時間） */
  hours: number;
  /** 残り時間（分） */
  minutes: number;
  /** 残り時間（秒） */
  seconds: number;
  /** 総残り時間（秒） */
  totalSeconds: number;
  /** 期限切れ・リセット完了フラグ */
  isExpired: boolean;
  /** UI表示用にフォーマットされた文字列 */
  formatted: string;
  /** リセット日時の詳細文字列（例: "8月17日 09:42"） */
  exactResetDateTime: string;
}

/**
 * 指定ターゲット日時と現在時刻との差分からカウントダウン情報を算定します。
 *
 * @param targetIsoString - リセット時刻のISO8601文字列
 * @param isWeeklyWindow - 1週間枠の場合 true（月日・時刻で表示）
 * @returns TimeDiff 構造体
 */
export function getCountdown(targetIsoString: string, isWeeklyWindow: boolean = false): TimeDiff {
  const target = new Date(targetIsoString);
  const targetMs = target.getTime();
  const now = Date.now();
  const diffMs = targetMs - now;

  // リセット日時のフォーマット（例: "8月17日 09:42"）
  const month = target.getMonth() + 1;
  const day = target.getDate();
  const hoursStr = target.getHours().toString().padStart(2, '0');
  const minutesStr = target.getMinutes().toString().padStart(2, '0');
  const exactResetDateTime = isNaN(targetMs) ? "不明" : `${month}月${day}日 ${hoursStr}:${minutesStr} リセット`;

  if (isNaN(targetMs) || diffMs <= 0) {
    return {
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalSeconds: 0,
      isExpired: true,
      formatted: "リセット完了",
      exactResetDateTime,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');

  let formatted = "";
  if (isWeeklyWindow) {
    // 1週間枠は残り日数ではなく「何月何日 何時何分」を明記
    formatted = `${month}月${day}日 ${hoursStr}:${minutesStr}`;
  } else if (hours > 24) {
    formatted = `${month}月${day}日 ${hoursStr}:${minutesStr}`;
  } else {
    formatted = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  return {
    hours,
    minutes,
    seconds,
    totalSeconds,
    isExpired: false,
    formatted,
    exactResetDateTime,
  };
}

export function formatDateTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return d.toLocaleString("ja-JP", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return isoString;
  }
}
