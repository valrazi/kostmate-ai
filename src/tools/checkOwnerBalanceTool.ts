import { AIMessage, tool } from "langchain";
import * as z from 'zod';

export const checkOwnerBalanceTool = tool(
    async (input, config) => {
        // Implement the logic to check the owner's balance of branches and rooms
        // This is a placeholder implementation. Replace it with actual API calls or database queries.
        const balanceInfo = {
            totalBranches: 3,
            totalRooms: 30,
            remainingBranchQuota: 1,
            remainingRoomQuota: 20,
        };
        return JSON.stringify({
            messages: [new AIMessage({ content: `Kakak sudah mendaftarkan ${balanceInfo.totalBranches} branch dengan total ${balanceInfo.totalRooms} kamar. Kakak masih memiliki ${balanceInfo.remainingBranchQuota} kuota branch dan ${balanceInfo.remainingRoomQuota} kuota kamar lagi untuk didaftarkan.` })],
            isFinished: true
        });
    },
    {
        name: "tool_check_owner_balance",
        description: "Gunakan tool ini untuk memeriksa kuota atau sisa branch dan room yang dimiliki oleh owner. Sajikan data tersebut dalam format yang mudah dipahami, misalnya: 'Halo! Berikut adalah ringkasan kuota branch dan room yang Anda miliki:**Branch:** Anda telah mendaftarkan x branch dan masih memiliki **x kuota branch** tersisa. **Room:** Anda telah mendaftarkan x kamar dan masih memiliki **x kuota kamar** tersisa.'",
    }
)