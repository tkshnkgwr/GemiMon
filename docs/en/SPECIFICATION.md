# Technical Specification
 
## 1. Monitored Quota Categories

**GemiMon** aggregates and visualizes AI resource quotas across 5 major categories:

| Category         | Target AI Model / Surface               | Tracking Window                  | Limit Unit |
| :--------------- | :-------------------------------------- | :------------------------------- | :--------- |
| **WebChat**      | Gemini Web UI (2.0 / 1.5)               | 5-hour rolling + 1-week rollup   | Prompts    |
| **Agent**        | Gemini Advanced / Deep Research         | 5-hour rolling + 1-week rollup   | Runs       |
| **Claude Chat**  | AntiGravity Claude 3.5 / 3.7 Sonnet     | 5-hour rolling + 1-week rollup   | Prompts    |
| **Claude Agent** | AntiGravity Claude 3.7 Agent Mode       | 5-hour rolling + 1-week rollup   | Runs       |
| **API Limits**   | Google AI Studio Gemini API             | Real-time RPM + Daily RPD        | Requests   |

---

## 2. Mathematical Formulations & Forecasting

### ① Token Consumption Estimation
Calculated by multiplying prompt count $N$ by the estimated average context size $T = 2,500 \text{ tokens}$:
$$\text{Estimated Tokens} = N \times 2,500$$

### ② Ordinary Least Squares (OLS) Linear Regression Cost Projection
From daily cost history $(x_i, y_i)$, slope $m$ and intercept $b$ are computed to estimate the 30-day projected cost:
$$m = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2}$$
$$\text{Projected Monthly Total} = \max(\text{Daily Average} \times 30, \text{Current Total})$$

---

## 3. Alert Status Thresholds

| Status Level | Usage (%) / Condition         | UI Indicator  | Audio Alert          | Mobile Push |
| :----------- | :---------------------------- | :------------ | :------------------- | :---------- |
| **Normal**   | $0\% \le \text{Usage} < 75\%$ | Standard      | None                 | None        |
| **Warning**  | $75\% \le \text{Usage} < 90\%$| Amber Warning | D5 (587 Hz) Sine     | None        |
| **Danger**   | $\text{Usage} \ge 90\%$       | Red Danger    | A5 (880 Hz) Sawtooth | Webhook POST|

## 4. Refresh Rate Cycles
- Users can choose 1s, 2s, or 5s update intervals in Settings to optimize for low-resource hardware.
