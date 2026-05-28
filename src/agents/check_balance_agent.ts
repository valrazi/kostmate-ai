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
const llm = llmInstance;
const tools = [checkOwnerBalanceTool];
const llmWithTools = llm.bindTools(tools)

const checkBalanceWorkflow = new StateGraph(DefaultState)
    .addNode("agent", async (state) => {
        console.log("[Agent Node] Current State:", state);
        const response = await llmWithTools.invoke([
            {
                role: "system",
                content: `Kamu adalah Agen Cek Kuota Branch dan Room Owner. Tugasmu memandu owner menampilkan informasi kuota branch dan room mereka. 
            CRITICAL RULES:
            1. Di turn pertama (awal percakapan), jangan ragu dan jangan bertanya ke user soal nomor HP, MSISDN, atau ID Owner. LANGSUNG PANGGIL 'tool_check_owner_balance' sekarang juga untuk mendapatkan informasi kuota. Sistem backend sudah mengonfigurasi autentikasinya secara otomatis.
            2. Setelah 'tool_check_owner_balance' mengembalikan informasi kuota, tampilkan tampilkan ringkasan kuota branch dan room owner.`
            },
            ...state.messages
        ]);
        return { messages: [response] };
    })
    .addNode("tools", new ToolNode(tools));

checkBalanceWorkflow.addEdge(START, "agent");
checkBalanceWorkflow.addConditionalEdges(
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
checkBalanceWorkflow.addEdge("tools", "agent");

export const checkBalanceGraphAgent = checkBalanceWorkflow.compile();