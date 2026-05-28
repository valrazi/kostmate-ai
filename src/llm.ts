import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatDeepSeek } from "@langchain/deepseek";
import * as dotenv from "dotenv";
dotenv.config();
export const llmInstance = new ChatGoogleGenerativeAI({ model: "gemini-3.1-flash-lite", temperature: 0, apiKey: process.env.GOOGLE_API_KEY })

// export const llmInstance = new ChatDeepSeek({ model: "deepseek-v4-flash", temperature: 0, apiKey: process.env.DEEPSEEK_API_KEY })