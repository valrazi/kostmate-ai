import { ChatDeepSeek } from "@langchain/deepseek";
import { START, StateGraph } from "@langchain/langgraph";
import { tool } from "langchain";
import * as z from 'zod';
import { DefaultState } from "../states/default.ts";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { AIMessage, isAIMessage } from "@langchain/core/messages";
import { registerRoomTool } from "../tools/registerRoomTool.ts";
import { getOwnerBranchesTool } from "../tools/getOwnerBranchesTool.ts";
import { llmInstance } from "../llm.ts";
import { checkOwnerBalanceTool } from "../tools/checkOwnerBalanceTool.ts";
import { get } from "node:http";
import { getRoomsBranchesTool } from "../tools/getRoomsBranchesTool.ts";
import { getRoomDetailTool } from "../tools/getRoomDetail.ts";
const llm = llmInstance;
const tools = [getOwnerBranchesTool, getRoomsBranchesTool, getRoomDetailTool];
const llmWithTools = llm.bindTools(tools)

const checkRoomDetailWorkflow = new StateGraph(DefaultState)
    .addNode("agent", async (state) => {
        console.log("[Agent Node] Current State:", state);
        const response = await llmWithTools.invoke([
            {
                role: "system",
                content: `Kamu adalah Agen Cek Detail Kamar. Tugasmu memandu owner menampilkan informasi detail kamar mereka. 
            CRITICAL RULES:
            1. Di turn pertama (awal percakapan), jangan ragu dan jangan bertanya ke user soal nomor HP, MSISDN, atau ID Owner. LANGSUNG PANGGIL 'tool_get_owner_branches' sekarang juga untuk mendapatkan daftar cabang. Sistem backend sudah mengonfigurasi autentikasinya secara otomatis.
            2. Setelah 'tool_get_owner_branches' mengembalikan daftar cabang, tampilkan daftar tersebut dan minta user memilih salah satu cabang.
            3. Setelah user memilih cabang, LANGSUNG PANGGIL 'tool_get_rooms_branches' untuk mendapatkan daftar kamar di cabang tersebut. Sistem backend sudah mengonfigurasi autentikasinya secara otomatis.
            4. Setelah 'tool_get_rooms_branches' mengembalikan daftar kamar, tampilkan daftar tersebut dan minta user memilih salah satu kamar.
            5. Setelah user memilih kamar, LANGSUNG PANGGIL 'tool_get_room_detail' untuk mendapatkan detail kamar tersebut. Sistem backend sudah mengonfigurasi autentikasinya secara otomatis.`
            },
            ...state.messages
        ]);
        return { messages: [response] };
    })
    .addNode("tools", new ToolNode(tools));

checkRoomDetailWorkflow.addEdge(START, "agent");
checkRoomDetailWorkflow.addConditionalEdges(
    "agent",
    (state) => {
        const lastMsg = state.messages[state.messages.length - 1];

        // Cek apakah pesan terakhir benar-benar tipe AIMessage dan punya tool_calls
        if (lastMsg && lastMsg.type === "ai") {
            const aiMsg = lastMsg as AIMessage;
            if (aiMsg.tool_calls && aiMsg.tool_calls.length > 0) {
                return "tools";
            }
        }

        return "end";
    },
    { tools: "tools", end: "__end__" }
);
checkRoomDetailWorkflow.addEdge("tools", "agent");

export const checkRoomDetailGraphAgent = checkRoomDetailWorkflow.compile();