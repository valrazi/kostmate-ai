import { AIMessage, tool } from "langchain";
import * as z from 'zod';

export const getRoomDetailTool = tool(
    async (input, config) => {
        // Implement the logic to check the owner's balance of branches and rooms
        // This is a placeholder implementation. Replace it with actual API calls or database queries.
        const rooms = [
            { id: "room1", name: "Room 1", branch: "Branch 1", type: "Laki-laki", customerName: "John Doe", lastInvoice: { amount: 1000000, dueDate: "2024-07-31", status: "Belum Dibayar" }, registeredAt: "2024-06-01" },
            { id: "room2", name: "Room 2", branch: "Branch 1", type: "Perempuan", customerName: "Jane Smith", lastInvoice: { amount: 1500000, dueDate: "2024-08-15", status: "Lunas" }, registeredAt: "2024-06-02" },
            { id: "room3", name: "Room 3", branch: "Branch 2", type: "Mixed", customerName: "Bob Johnson", lastInvoice: { amount: 2000000, dueDate: "2024-08-30", status: "Belum Dibayar" }, registeredAt: "2024-06-03" },
            { id: "room4", name: "Room 4", branch: "Branch 2", type: "Laki-Laki", customerName: "Alice Williams", lastInvoice: { amount: 1200000, dueDate: "2024-09-10", status: "Belum Dibayar" }, registeredAt: "2024-06-04" },
            { id: "room5", name: "Room 5", branch: "Branch 3", type: "Perempuan", customerName: "Charlie Brown", lastInvoice: { amount: 1800000, dueDate: "2024-09-25", status: "Lunas" }, registeredAt: "2024-06-05" },
        ];
        return JSON.stringify({
            data: rooms,
            isFinished: true
        });
    },
    {
        name: "tool_get_room_detail",
        description: "Gunakan tool ini untuk memeriksa detail kamar berdasarkan ID kamar yang dipilih. Sajikan data tersebut dalam format yang mudah dipahami. Seperti: 'Berikut adalah detail kamar yang Anda pilih:\n- **Nama Kamar:** Room x\n- **Cabang:** Branch x\n- **Tipe Kamar:** Laki-laki\n- **Nama Penyewa:** John Doe\n- **Tagihan Terakhir:** Rp 1.000.000, Jatuh Tempo: 31 Juli 2024, Status: Belum Dibayar\n- **Tanggal Terdaftar:** 01 Juni 2024'",
        schema: z.object({
            roomId: z.string().describe('ID dari kamar yang ingin diperiksa detailnya'),
        }),
    }
)