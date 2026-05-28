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
const llm = llmInstance;
const tools = [getOwnerBranchesTool, registerRoomTool];
const llmWithTools = llm.bindTools(tools)

const roomWorkflow = new StateGraph(DefaultState)
    .addNode("agent", async (state) => {
        console.log("[Agent Node] Current State:", state);
        const response = await llmWithTools.invoke([
            {
                role: "system",
                content: `Kamu adalah Agen Registrasi Kamar Kos. Tugasmu memandu owner menambahkan kamar baru. 
            CRITICAL RULES:
            1. Di turn pertama (awal percakapan), jangan ragu dan jangan bertanya ke user soal nomor HP, MSISDN, atau ID Owner. LANGSUNG PANGGIL 'tool_get_owner_branches' sekarang juga untuk mendapatkan data cabang milik owner. Sistem backend sudah mengonfigurasi autentikasinya secara otomatis.
            2. Setelah 'tool_get_owner_branches' mengembalikan daftar cabang, tampilkan daftar tersebut dan minta user memilih salah satu cabang.
            3. Jika user sudah memilih cabang, barulah lanjutkan untuk mengumpulkan data nomor kamar
            4. Lanjutkan mengumpulkan data nomor kamar dan tipe gender kamar, jangan langsung minta data nomor kamar dan tipe gender kamar. Setelah itu eksekusi pendaftaran.`
            },
            ...state.messages
        ]);
        return { messages: [response] };
    })
    .addNode("tools", new ToolNode(tools));

roomWorkflow.addEdge(START, "agent");
roomWorkflow.addConditionalEdges(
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
roomWorkflow.addEdge("tools", "agent");

export const roomGraphAgent = roomWorkflow.compile();