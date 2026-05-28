import { AIMessage, tool } from "langchain";
import * as z from 'zod';

export const getRoomsBranchesTool = tool(
    async (input, config) => {
        // Implement the logic to check the owner's balance of branches and rooms
        // This is a placeholder implementation. Replace it with actual API calls or database queries.
        const rooms = [
            { id: "room1", name: "Room 1", branch: "Branch 1", type: "Laki-laki" },
            { id: "room2", name: "Room 2", branch: "Branch 1", type: "Perempuan" },
            { id: "room3", name: "Room 3", branch: "Branch 2", type: "Mixed" },
            { id: "room4", name: "Room 4", branch: "Branch 2", type: "Laki-Laki" },
            { id: "room5", name: "Room 5", branch: "Branch 3", type: "Perempuan" },
        ];
        return JSON.stringify(rooms);
    },
    {
        name: "tool_get_rooms_branches",
        description: "Gunakan tool ini untuk memeriksa daftar kamar berdasarkan branch yang dipilih. Sajikan data tersebut dalam format yang mudah dipahami.",
        schema: z.object({
            branch: z.string().describe('Nama atau ID cabang kos yang ingin diambil kamar-kamarnya'),
        }),
    }
)