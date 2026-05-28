import { StringOutputParser } from "@langchain/core/output_parsers";
import { llmInstance } from "./llm.ts";
import { KosAgentState } from "./states/global.ts";
import { AGENT_REGISTRY } from "./agents/registry.ts";
import { END, START, StateGraph } from "@langchain/langgraph";
import { AIMessage } from "langchain";
import type { RunnableConfig } from "@langchain/core/runnables";
import { deteksiIntent } from "./intentEngine.ts";
export class KosOrchestrator {
    private llm = llmInstance;
    private checkpointer: any;

    constructor(checkpointer: any) {
        this.checkpointer = checkpointer;
    }

    private async routerNode(state: typeof KosAgentState.State) {
        const { currentActiveAgent, isCurrentAgentFinished, messages, msisdn } = state;
        const lastChat = messages[messages.length - 1].content.toString();

        // agent belom kelar, rerouting lg ke agent itu
        if (currentActiveAgent && !isCurrentAgentFinished) {
            console.log(`[RouterNode] Rerouting to current active agent: ${currentActiveAgent}`);
            return { routeTo: currentActiveAgent }
        }

        const intentDetectionResult = await deteksiIntent(lastChat);
        console.log(`[routerNode] intent detection ${JSON.stringify(intentDetectionResult, null, 2)}`)
        if(intentDetectionResult.intent === "greetings") {
            return { routeTo: "greeting" }
        }

        // intent detection logic, buat nentuin target agent
        console.log(`[RouterNode] Running intent detection on message: ${lastChat}`);
        const prompt = `Analisis teks user. Pilih satu nama agen yang paling cocok dari opsi berikut:
        - create_room_agent: Jika user ingin menambah/mendaftarkan kamar/room baru ke cabang kos.
        - check_balance_agent: Jika user ingin mengecek kuota branch dan room yang dimiliki.
        - check_branches_detail_agent: Jika user ingin mengecek detail branch yang dimiliki, termasuk jumlah kamar dan ketersediaan kamar berdasarkan jenis kelamin.
        - check_room_detail_agent: Jika user ingin mengecek detail kamar tertentu, seperti nama kamar, tipe kamar, nama penyewa, tagihan terakhir, tanggal terdaftar, dan informasi terkait lainnya.
        Jika tidak cocok dengan keduanya, balas 'none'.
        
        Teks User: "${lastChat}"
        Respons kamu (HANYA NAMA AGEN):`

        const response = await this.llm.pipe(new StringOutputParser()).invoke(prompt);
        const result = response.trim().toLowerCase();
        console.log(`[RouterNode] Intent detection result: ${result}`);
        return { routeTo: ["create_room_agent", "check_balance_agent", "check_branches_detail_agent", "check_room_detail_agent", "greeting"].includes(result) ? result : "none" };
    }

    private async authInterceptorNode(state: typeof KosAgentState.State, config?: RunnableConfig) {
        const { msisdn, isAwaitingMsisdn, messages, routeTo, currentActiveAgent } = state;
        const lastChat = messages[messages.length - 1].content.toString().trim();
        console.log(state)
        console.log(config?.configurable)
        if (config?.configurable?.msisdn) {
            console.log(`[interceptor] MSISDN detected from HTTP Request: ${config?.configurable?.msisdn}`)
            // const phoneRegex = /\b(628|08)\d{8,11}\b/;
            // const matched = config?.configurable?.msisdn.match(phoneRegex);
            const matched = config?.configurable?.msisdn
            if (matched) {
                console.log("[Interceptor] Valid MSISDN found in request config:", matched[0]);
                const validMsisdn = matched[0];
                console.log({
                    isFinished: false,
                    msisdn: validMsisdn,
                    isAwaitingMsisdn: false,
                    routeTo,
                })

                return {
                    isFinished: false,
                    msisdn: validMsisdn,
                    isAwaitingMsisdn: false,
                    routeTo: routeTo, // Kembalikan rute ke agen yang sama seperti sebelum disetop oleh interceptor
                    // routeTo dipertahankan, alur otomatis akan lanjut ke agen tujuan awal!
                };
            }
        }
        // Jika user mengakses fitur umum (bukan agent_customer/room) atau sudah punya msisdn valid, lolos!
        if (routeTo === "none" || msisdn) return {};

        // KONDISI A: Interceptor sedang menunggu user mengetik nomor HP (Turn Kedua)
        if (isAwaitingMsisdn) {
            console.log("[Interceptor] Memvalidasi nomor msisdn manual...");

            // Validasi format nomor menggunakan Regex (contoh: wajib angka 628xxx atau 08xxx dengan panjang 10-13 digit)
            const phoneRegex = /\b(628|08)\d{8,11}\b/;
            const matched = lastChat.match(phoneRegex);

            if (matched) {
                const validMsisdn = matched[0];
                console.log("[Interceptor] Nomor valid ditemukan:", validMsisdn);

                return {
                    isFinished: false,
                    msisdn: validMsisdn,
                    isAwaitingMsisdn: false,
                    routeTo: currentActiveAgent, // Kembalikan rute ke agen yang sama seperti sebelum disetop oleh interceptor
                    // routeTo dipertahankan, alur otomatis akan lanjut ke agen tujuan awal!
                };
            } else {
                // Jika format ngawur/tidak valid, gagalkan akses!
                console.log("[Interceptor] Validasi Gagal. Nomor tidak valid.");
                return {
                    routeTo: "auth_failed", // Belokkan rute ke kegagalan
                    isAwaitingMsisdn: false,
                    messages: [
                        new AIMessage({ content: "❌ Format nomor yang Kakak masukkan tidak valid. Akses pendaftaran dibatalkan. Silakan ketik ulang perintah jika ingin mencoba lagi." })
                    ]
                };
            }
        }

        // KONDISI B: Chat pertama kali, user mau masuk agen tapi msisdn kosong di checkpointer
        console.log("[Interceptor] Msisdn kosong. Mencegat alur dan meminta input... + ", JSON.stringify(state));
        return {
            currentActiveAgent: routeTo,
            routeTo: "ask_msisdn", // Mengubah rute sementara agar dihentikan oleh conditional edge
            isAwaitingMsisdn: true, // Nyalakan gembok penanda di checkpointer
            isFinished: false,
            messages: [
                new AIMessage({ content: "Untuk melanjutkan proses ini, boleh tolong infokan nomor WhatsApp/HP Kakak yang terdaftar? (Contoh: 081234xxx)" })
            ]
        };

    }

    private async agentCallerNode(state: typeof KosAgentState.State, kwargs?: any) {
        const { routeTo, msisdn } = state;
        if (!routeTo || ["auth_failed", "ask_msisdn"].includes(routeTo)) return {};

        if(routeTo === "none") {
            state.messages = []
            state.currentActiveAgent = null;
            return {
                messages: [new AIMessage({ content: "Maaf Kak, Aku hanya bisa membantu terkait layanan Kosmate." })]
            };
        }

        if(routeTo === "greeting") {
            state.messages = []
            state.currentActiveAgent = null;
            return {
                messages: [new AIMessage({ content: "Halo Kak! Ada yang bisa Kostmate saya bantu hari ini? 😊" })]
            };
        }
        const targetAgent = AGENT_REGISTRY[routeTo];

        if (!targetAgent) {
            console.error(`[Error] Agen ${routeTo} terdaftar di Router tapi grafnya belum di-import!`);
            return {};
        }
        const childThreadId = `${routeTo}-${kwargs?.configurable?.thread_id}`;

        console.log(targetAgent, routeTo, msisdn, childThreadId);
        console.log("[DEBUG CALLER] Isi state.messages yang akan dikirim:", JSON.stringify(state.messages, null, 2));

        if (!state.messages || state.messages.length === 0) {
            console.error("[DEBUG CALLER] ERROR: Array messages kosong melompong!");
        }

        const MAX_MEMORY_LIMIT = 12;
        const totalMessages = state.messages.length;
        const slicedMessages = totalMessages > MAX_MEMORY_LIMIT
            ? state.messages.slice(-MAX_MEMORY_LIMIT)
            : state.messages;

        const agentResult = await targetAgent.invoke(
            { messages: slicedMessages },
            { configurable: { thread_id: childThreadId, msisdn } }
        )

        // Deteksi apakah di chat terakhir sub-graph mengembalikan sinyal "isFinished" via tool handler
        const lastToolOutput = agentResult.messages[agentResult.messages.length - 2]?.content;
        let isAgentFinished = false;
        let extractedUiPayload = null;

        try {
            const parsed = JSON.parse(lastToolOutput);
            if (parsed?.isFinished) {
                isAgentFinished = true;
                state.messages = []
                state.currentActiveAgent = null;
                console.log(`[AgentCallerNode] Agent ${routeTo} signaled completion. Clearing active agent lock and chat history.`);
            }
            console.log(`[AgentCallerNode] Parsed tool output:`, parsed);
        } catch (e) {
            // Kalau output terakhir bukan JSON, anggap agent belum selesai
            console.warn(`[AgentCallerNode] Output terakhir bukan JSON, anggap agent ${routeTo} belum selesai.`);
            isAgentFinished = false;
        }

        try {
            const parsed = JSON.parse(lastToolOutput);
            if (parsed?.uiPayload) {
                extractedUiPayload = parsed.uiPayload;
            }
        } catch (e) {
            console.warn(`[AgentCallerNode] Failed to parse UI payload from agent ${routeTo}.`);
            extractedUiPayload = null;
        }

        return {
            messages: [agentResult.messages[agentResult.messages.length - 1]], // Ambil pesan chat terakhir bot
            currentActiveAgent: isAgentFinished ? null : routeTo, // Jika selesai, bersihkan gembok
            isCurrentAgentFinished: isAgentFinished,
            uiPayload: extractedUiPayload, // Kirim UI payload ke state untuk diteruskan ke response handler
        };
    }

    public compile() {
        const pipeline = new StateGraph(KosAgentState)
            .addNode("router", this.routerNode.bind(this))
            .addNode("interceptor", this.authInterceptorNode.bind(this))
            .addNode("agent_caller", this.agentCallerNode.bind(this));

        pipeline.addEdge(START, "router");
        pipeline.addEdge("router", "interceptor");

        pipeline.addConditionalEdges(
            "interceptor",
            (state) => {
                if (state.routeTo === "ask_msisdn") return "intercept_stop";
                if (state.routeTo === "auth_failed") return "intercept_stop";
                return "continue";
            },
            {
                continue: "agent_caller", // Jika msisdn ada/sukses tervalidasi, lolos ke agen tujuan
                intercept_stop: END       // Jika minta msisdn atau gagal, rem graf langsung berhenti di sini
            }
        );

        pipeline.addEdge("agent_caller", END);

        return pipeline.compile({ checkpointer: this.checkpointer });
    }
}