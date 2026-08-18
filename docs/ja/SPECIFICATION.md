# 機能・詳細仕様書 (Specification)

## 1. クォータモデルカテゴリー

本アプリケーション（GemiMon）は以下の5大カテゴリーのAI利用枠を一元管理・監視します:

| カテゴリー       | 対象AIモデル / 環境                     | 監視ウィンドウ                   | 制限単位   |
| :--------------- | :-------------------------------------- | :------------------------------- | :--------- |
| **WebChat**      | Gemini Web UI (2.0 / 1.5)               | 5時間ローリング枠 + 1週間累積枠  | プロンプト |
| **Agent**        | Gemini Advanced / Deep Research         | 5時間ローリング枠 + 1週間累積枠  | 実行回数   |
| **Claude Chat**  | AntiGravity Claude 3.5 / 3.7 Sonnet     | 5時間ローリング枠 + 1週間累積枠  | プロンプト |
| **Claude Agent** | AntiGravity Claude 3.7 Agent 自律実行   | 5時間ローリング枠 + 1週間累積枠  | 実行回数   |
| **API Limits**   | Google AI Studio Gemini API             | リアルタイム RPM + 日次 RPD      | リクエスト |

---

## 2. 演算ロジック & トークン推計式

### ① トークン消費推計式
プロンプト回数 $N$ に対し、平均コンテキストサイズ $T = 2,500 \text{ tokens}$ を乗じた推計値を自動計算:
$$\text{Estimated Tokens} = N \times 2,500$$

### ② 最小二乗法 (OLS) によるコスト着地予測
日別コスト履歴 $(x_i, y_i)$ から傾き $m$ と切片 $b$ を算出し、30日着地予測金額を導出:
$$m = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2}$$
$$\text{Projected Monthly Total} = \max(\text{Daily Average} \times 30, \text{Current Total})$$

---

## 3. アラート判定閾値

| アラート状態 | 使用率 (%) / 条件             | 画面表示       | 音声アラート           | モバイルPush |
| :----------- | :---------------------------- | :------------- | :--------------------- | :----------- |
| **Normal**   | $0\% \le \text{Usage} < 75\%$ | 通常カラー     | なし                   | なし         |
| **Warning**  | $75\% \le \text{Usage} < 90\%$| イエロー警告   | D5 (587 Hz) サイン波   | なし         |
| **Danger**   | $\text{Usage} \ge 90\%$       | レッド警戒     | A5 (880 Hz) ノコギリ波 | Webhook 送信 |

---

## 4. 動作周期設定
- タイマー駆動による低負荷設計: 1秒・2秒・5秒から選択可能（低スペック環境では5秒設定によりCPU負荷を極小化）。

