/**
 * @file quotaCalculator.test.ts
 * @description quotaCalculator.ts の単体テストコード。
 */

import {
  calculateUsagePercentage,
  estimateTokenCount,
  convertUsdToJpy,
  getAlertStatusLevel,
} from './quotaCalculator';

/**
 * スタンドアロンまたはテストランナー環境で実行可能なテストスイート
 */
export function runQuotaCalculatorTests(): { passed: number; failed: number; errors: string[] } {
  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assertEqual<T>(actual: T, expected: T, testName: string) {
    if (actual === expected) {
      passed++;
    } else {
      failed++;
      errors.push(`[FAILED] ${testName}: Expected ${expected}, but got ${actual}`);
    }
  }

  // 1. パーセンテージ計算テスト
  assertEqual(calculateUsagePercentage(50, 100), 50, '50/100 should be 50%');
  assertEqual(calculateUsagePercentage(0, 100), 0, '0/100 should be 0%');
  assertEqual(calculateUsagePercentage(120, 100), 100, '120/100 capped at 100%');
  assertEqual(calculateUsagePercentage(10, 0), 0, '0 limit returns 0%');

  // 2. トークン推計テスト
  assertEqual(estimateTokenCount(10), 25000, '10 requests should be 25,000 tokens');
  assertEqual(estimateTokenCount(0), 0, '0 requests should be 0 tokens');

  // 3. 通貨換算テスト
  assertEqual(convertUsdToJpy(10, 150), 1500, '$10 at 150 JPY should be 1500 JPY');
  assertEqual(convertUsdToJpy(0.5, 150), 75, '$0.5 at 150 JPY should be 75 JPY');

  // 4. アラートステータスレベルテスト
  assertEqual(getAlertStatusLevel(50), 'normal', '50% status level is normal');
  assertEqual(getAlertStatusLevel(80), 'warning', '80% status level is warning');
  assertEqual(getAlertStatusLevel(92), 'danger', '92% status level is danger');

  return { passed, failed, errors };
}

// Node環境またはスタンドアロン実行時のセルフチェック
if (typeof process !== 'undefined' && process.env.NODE_ENV === 'test') {
  const result = runQuotaCalculatorTests();
  if (result.failed > 0) {
    console.error('Unit tests failed:', result.errors);
  } else {
    console.log(`All ${result.passed} unit tests passed successfully!`);
  }
}
