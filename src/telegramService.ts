import axios from 'axios';
import type { BotUiPayload } from './types/TelegramUpdate.ts'; // sesuaikan path importnya
import * as dotenv from 'dotenv'
dotenv.config()

class TelegramService {
    private botToken: string;
    private baseUrl: string;

    constructor() {
        // Ambil token dari environment variable
        this.botToken = process.env.TELEGRAM_BOT_TOKEN || "YOUR_BOT_TOKEN";
        this.baseUrl = `https://api.telegram.org/bot${this.botToken}`;
    }

    /**
     * Mengirim pesan teks ke user, mendukung penambahan komponen UI/Tombol
     * @param chatId ID Chat / ID User tujuan
     * @param text Pesan teks utama dari AI
     * @param uiPayload Data tombol opsional hasil olahan LangGraph
     */
    async sendMessage(chatId: number, text: string, uiPayload?: BotUiPayload): Promise<any> {
        const url = `${this.baseUrl}/sendMessage`;

        // 1. Setup payload dasar
        const payload: any = {
            chat_id: chatId,
            text: text,
            parse_mode: 'Markdown' // Agar AI kamu bisa kirim teks cetak tebal (*bold*), miring (_italic_), dll.
        };

        console.log("[TelegramService] Preparing to send message with payload:", JSON.stringify(uiPayload, null, 2));

        // 2. Jika ada uiPayload, rakit reply_markup sesuai tipenya
        // Gunakan uiPayload.type jika template_type undefined
        const buttonType = uiPayload?.template_type || (uiPayload as any)?.type;

        if (uiPayload && uiPayload.buttons && uiPayload.buttons.length > 0) {

            let formattedButtons = uiPayload.buttons;

            // Jika dari LangGraph dikirim berbentuk 1D Array (berjejer kesamping)
            if (!Array.isArray(formattedButtons[0])) {
                // Kita petakan (map) setiap tombol agar dibungkus array-nya masing-masing
                // Hasilnya: [{text: 'B1'}, {text: 'B2'}] AKAN MENJADI [[{text: 'B1'}], [{text: 'B2'}]]
                formattedButtons = (formattedButtons as any).map((button: any) => [button]);
            }

            if (buttonType === 'inline_keyboard') {
                payload.reply_markup = {
                    inline_keyboard: formattedButtons
                };
            } else if (buttonType === 'reply_keyboard') {
                payload.reply_markup = {
                    keyboard: formattedButtons,
                    resize_keyboard: true,
                    one_time_keyboard: true
                };
            }
        }

        // 3. Tembak ke API Telegram
        try {
            const response = await axios.post(url, payload);
            console.log(JSON.stringify(payload, null, 2));
            return response.data;
        } catch (error: any) {
            console.error(`[TelegramService Error] Gagal mengirim pesan ke ${chatId}:`);
            if (error.response) {
                // Error response dari server Telegram (misal: Token salah, Chat ID tidak ada)
                console.error(error.response.data);
            } else {
                console.error(error.message);
            }
            throw error;
        }
    }
}

export const telegramService = new TelegramService();