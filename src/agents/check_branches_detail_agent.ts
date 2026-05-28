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
import { getOwnerBranchesDetailTool } from "../tools/getOwnerBranchesDetailTool.ts";
const llm = llmInstance;
const tools = [getOwnerBranchesDetailTool];
const llmWithTools = llm.bindTools(tools)

const checkBranchesDetailWorkflow = new StateGraph(DefaultState)
    .addNode("agent", async (state) => {
        console.log("[Agent Node] Current State:", state);
        const response = await llmWithTools.invoke([
            {
                role: "system",
                content: `Kamu adalah Agen Cek Kuota Branch dan Room Owner. Tugasmu memandu owner menampilkan informasi kuota branch dan room mereka. 
            CRITICAL RULES:
            1. Di turn pertama (awal percakapan), jangan ragu dan jangan bertanya ke user soal nomor HP, MSISDN, atau ID Owner. LANGSUNG PANGGIL 'tool_get_owner_branches_detail' sekarang juga untuk mendapatkan informasi detail branch. Sistem backend sudah mengonfigurasi autentikasinya secara otomatis.
            2. Setelah 'tool_get_owner_branches_detail' mengembalikan informasi detail branch, tampilkan tampilkan ringkasan detailnya.`
            },
            ...state.messages
        ]);
        return { messages: [response] };
    })
    .addNode("tools", new ToolNode(tools));

checkBranchesDetailWorkflow.addEdge(START, "agent");
checkBranchesDetailWorkflow.addConditionalEdges(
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
checkBranchesDetailWorkflow.addEdge("tools", "agent");

export const checkBranchesDetailGraphAgent = checkBranchesDetailWorkflow.compile();