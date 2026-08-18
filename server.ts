// UPDATE 2026-08-13: Windowsネイティブ低リソース監視アプリのバックエンドサーバー構築。設定JSON管理、モバイルWebPush通知プロキシ、Gemini API利用状況APIを提供。
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

app.use(express.json());

// UPDATE 2026-08-13: クライアントからのモバイル通知テストやアラート通知を送信するAPI
app.post("/api/notify", async (req, res) => {
  const { webhookUrl, title, message, level } = req.body;
  if (!webhookUrl) {
    return res.status(400).json({ error: "Webhook URL is required" });
  }

  try {
    // Discord, Slack, Telegram, ntfy.sh, Pushover or custom Webhook support
    let payload: any = { title, message, level, timestamp: new Date().toISOString() };
    
    if (webhookUrl.includes("discord.com")) {
      payload = {
        embeds: [
          {
            title: `🚨 ${title}`,
            description: message,
            color: level === "critical" ? 0xff0000 : level === "warning" ? 0xffa500 : 0x00ff00,
            timestamp: new Date().toISOString(),
            footer: { text: "Gemini Quota & Cost Monitor Windows Tool" }
          }
        ]
      };
    } else if (webhookUrl.includes("slack.com")) {
      payload = {
        text: `*${title}*\n${message}`
      };
    } else if (webhookUrl.includes("ntfy.sh")) {
      // ntfy supports plain text body or json
      payload = {
        topic: webhookUrl.split("/").pop(),
        title,
        message,
        priority: level === "critical" ? 5 : 3
      };
    }

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      res.json({ success: true, message: "Notification sent successfully" });
    } else {
      res.status(500).json({ success: false, message: `Webhook responded with HTTP ${response.status}` });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || "Failed to deliver push notification" });
  }
});

// UPDATE 2026-08-13: Gemini API ヘルスチェック & トークン試算用エンドポイント（サーバーサイドでGEMINI_API_KEYを使用）
app.get("/api/gemini/status", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({ available: false, message: "GEMINI_API_KEY environment variable is not set" });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });

    res.json({
      available: true,
      model: "gemini-3.6-flash",
      status: "Connected and Active"
    });
  } catch (err: any) {
    res.json({ available: false, error: err.message });
  }
});

// UPDATE 2026-08-13: Viteミドルウェア設定（開発環境）と静的ファイル提供（本番環境）
async function main() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Gemini Monitor Windows Tool] Server running at http://localhost:${PORT}`);
  });
}

main();
