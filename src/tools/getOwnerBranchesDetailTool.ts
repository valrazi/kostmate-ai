import { AIMessage, tool } from "langchain";
import * as z from 'zod';

export const getOwnerBranchesDetailTool = tool(
    async (input, config) => {
        // Implement the logic to get the details of branches owned by the owner
        // This is a placeholder implementation. Replace it with actual API calls or database queries.
        const branchDetails = [
            { id: "branch1", name: "Branch 1", rooms: 10, availableRooms: {male: 5, female: 3, mixed: 2, total: 10} },
            { id: "branch2", name: "Branch 2", rooms: 15, availableRooms: {male: 0, female: 3, mixed: 2, total: 5} },
            { id: "branch3", name: "Branch 3", rooms: 5, availableRooms: {male: 2, female: 3, mixed: 1, total: 5} }
        ];
        return JSON.stringify({
            data: branchDetails,
            isFinished: true
        });
    },
    {
        name: "tool_get_owner_branches_detail",
        description: "Gunakan tool ini untuk memeriksa detail branch yang dimiliki oleh owner. Sajikan data tersebut dalam format yang mudah dipahami. Jabarkan detail setiap branch, termasuk jumlah kamar yang terdaftar di setiap branch dan jumlah kamar yang masih tersedia berdasarkan jenis kelamin. Contoh format output: 'Berikut adalah detail branch yang Anda miliki: - **Branch x:** x kamar (x untuk laki-laki, xuntuk perempuan, x untuk campur) - **Branch Y:** y kamar (y untuk laki-laki, y untuk perempuan, y untuk campur)'",
    }
)