import { tool } from 'langchain';
import * as z from 'zod';

export const getOwnerBranchesTool = tool(
    async (input, config) => {
        // Implement the logic to fetch branches owned by the user
        // This is a placeholder implementation. Replace it with actual API calls or database queries.
        const branches = [
            { id: 'branch1', name: 'Branch 1' },
            { id: 'branch2', name: 'Branch 2' },
            { id: 'branch3', name: 'Branch 3' },
        ];

        const telegramButtons = branches.map((branch) => ({
            text: `🏢 Cabang ${branch.name}`,
            callback_data: `select_branch_${branch.id}`,
        }));

        return JSON.stringify({
            // Pesan teks biasa sebagai fallback atau teks pengantar tombol
            text: "Silakan pilih salah satu cabang kos Kakak di bawah ini:",

            // Kirim struktur tombolnya ke atas
            uiPayload: {
                type: "inline_keyboard",
                buttons: telegramButtons
            }
        });
    },
    {
        name: 'tool_get_owner_branches',
        description: 'Gunakan tool ini untuk mendapatkan daftar cabang yang dimiliki oleh owner. Jika tidak ada cabang, kembalikan pesan yang sesuai. Jika ada cabang kembalikan dalam format tombol interaktif (inline keyboard) untuk Telegram dan persingkat text message hanya menajdi seperti "Silakan pilih salah satu cabang kos Kakak di bawah ini:".',
        schema: z.object({
            ownerId: z.string().describe('ID dari owner yang ingin diambil cabangnya'),
        }),
    }
);