import type { Request, Response } from "express";
import express from "express";
import { Redis } from "ioredis";
import { MemorySaver } from "@langchain/langgraph";
import { HumanMessage } from "@langchain/core/messages";
import { KosOrchestrator } from "./orchestrator.ts";
import { v4 as uuidv4 } from "uuid";
import type { TelegramUpdate } from "./types/TelegramUpdate.ts";
import axios from "axios";
import { telegramService } from "./telegramService.ts";

const app = express();
app.use(express.json()); // Middleware untuk membaca JSON payload

// Initialize Redis & LangGraph Orchestrator
const redis = new Redis({ host: "127.0.0.1", port: 6379 });
const memoryCheckpointer = new MemorySaver(); // Di produksi, ganti dengan PostgresSaver
const orchestrator = new KosOrchestrator(memoryCheckpointer);
const aiApp = orchestrator.compile();

/**
 * Helper: Mengelola Sesi WhatsApp via Redis (Rolling Expiration 2 Jam)
 */
async function getOrCreateSession(waNumber: string): Promise<string> {
  const redisKey = `wa_session:${waNumber}`;
  const existingSession = await redis.get(redisKey);

  if (existingSession) {
    // Refresh masa aktif sesi (Nambah 2 jam lagi dari sekarang)
    await redis.expire(redisKey, 7200);
    return existingSession;
  }

  // Jika sesi mati atau user baru, generate UUID baru
  const newSessionId = uuidv4();
  await redis.set(redisKey, newSessionId, "EX", 7200);
  return newSessionId;
}

// ================================================================
// ENDPOINT: Webhook WhatsApp API (REST API)
// ================================================================
app.post("/webhook/telegram", async (req: Request, res: Response): Promise<void> => {
  try {
    const payload = req.body as TelegramUpdate;

    let senderMsisdn: number | undefined;
    let userMessage: string | undefined;
    let callbackQueryId: string | undefined;

    // 1. Ekstrak data berdasarkan tipe Update yang masuk (Chat Biasa VS Callback Button)
    if (payload.message) {
      // Skenario A: Chat Biasa
      senderMsisdn = payload.message.chat.id;
      userMessage = payload.message.text;
    } else if (payload.callback_query) {
      // Skenario B: Tombol Inline Diklik
      callbackQueryId = payload.callback_query.id;
      senderMsisdn = payload.callback_query.from.id;
      userMessage = payload.callback_query.data; // Gunakan callback_data sebagai text input untuk AI

      // WAJIB: Jawab callback query segera supaya jam pasir di HP user hilang
      const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "YOUR_BOT_TOKEN";
      axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/answerCallbackQuery`, {
        callback_query_id: callbackQueryId
      }).catch(err => console.error("[Telegram API Error] Gagal answerCallbackQuery:", err.message));
    }

    // Validasi payload
    if (!senderMsisdn || !userMessage) {
      res.status(200).json({ status: "ignored", message: "Payload does not contain valid message or callback data" });
      return;
    }

    console.log(`\n[Webhook] Incoming Event from ${senderMsisdn}: "${userMessage}"`);

    // 2. Ambil atau buat Session ID (Thread ID) berdasarkan id pengirim
    const sessionId = await getOrCreateSession(senderMsisdn + "");
    console.log(`[Webhook] Assigned Session ID (Thread ID): ${sessionId}`);

    // 3. Tembakkan ke Master Orchestrator LangGraph
    const aiResult = await aiApp.invoke(
      {
        messages: [new HumanMessage({ content: userMessage })]
      },
      {
        configurable: {
          thread_id: sessionId,       // Mengunci state sesi global via checkpointer
          msisdn: senderMsisdn        // Disuapi ke interceptor & tools anak agen
        }
      }
    );

    // 4. Ambil pesan terakhir yang dihasilkan oleh AI Agent
    const finalBotMessage = aiResult.messages[aiResult.messages.length - 1]?.content;
    const botUiPayload = aiResult.uiPayload; // Ambil UI payload jika ada
    console.log(`[Webhook] AI Response: "${finalBotMessage}"`);

    // 5. Kirim balik ke Telegram User melalui API Gateway / SDK kamu
    await telegramService.sendMessage(senderMsisdn, finalBotMessage.toString(), botUiPayload);

    // 6. Kembalikan response 200 OK ke Webhook Telegram
    res.status(200).json({
      status: "success",
      sessionId: sessionId,
      response: {
        text: finalBotMessage,
        uiPayload: botUiPayload
      }
    });

  } catch (error) {
    console.error("[Webhook Error]", error);
    res.status(500).json({ status: "error", message: "Internal Server Error" });
  }
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Kos Management AI Agent Server is running on port ${PORT}`);
});