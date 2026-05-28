import { AIMessage, tool } from "langchain";
import * as z from 'zod'
const handleSaveRoom = async (branchId: string, roomName: string, gender: string) => {
    // Implement the logic to save the room details
    // TODO
    return 'Room saved successfully!';
}

export const registerRoomTool = tool(
    async (input, config) => {
        console.log(input, config);
        await handleSaveRoom(input.branch, input.roomNo, input.type);
        return JSON.stringify({
            messages: [new AIMessage({ content: `Kamar ${input.roomNo} di Branch ${input.branch} telah berhasil didaftarkan sebagai kamar khusus ${input.type}.` })],
            isFinished: true 
        });
    },
    {
        name: "tool_register_room",
        description: "Gunakan tool ini HANYA jika data ruangan (Nama/ID Branch, Nomor Kamar, dan Tipe Gender Kamar) sudah siap disubmit. Setelah berhasil disubmit dan kamar tersimpan, balas dengan pesan konfirmasi 'Kamar {roomNo} di Branch {branch} telah berhasil didaftarkan sebagai kamar khusus {type}.'.",
        schema: z.object({
            branch: z.string().describe("Nama atau ID cabang kos"),
            roomNo: z.string().describe("Nomor atau kode kamar baru, contoh: A1, 102"),
            type: z.enum(["Laki-laki", "Perempuan", "Campur"]).describe("Kategori peruntukan gender kamar"),
        })
    }
)