import dotenv from "dotenv";
import { info, warn } from "../utils/logger.js";
import config from "../config/config.json" with { type: "json" };

dotenv.config();

const botToken = process.env[config.telegram.botTokenEnv];
const chatId = process.env[config.telegram.chatIdEnv];

function isConfigured(): boolean {
  return Boolean(botToken && chatId);
}

export async function sendAlert(message: string): Promise<void> {
  if (!isConfigured()) {
    info("Telegram not configured. Skipping alert.");
    return;
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const body = JSON.stringify({
      chat_id: chatId,
      text: message,
      parse_mode: "HTML",
    });

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });

    if (!response.ok) {
      warn(`Telegram send failed: ${response.status} ${response.statusText}`);
      return;
    }

    info("Telegram alert sent.");
  } catch (e) {
    warn(`Telegram error: ${e instanceof Error ? e.message : String(e)}`);
  }
}