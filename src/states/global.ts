import { Annotation } from "@langchain/langgraph";
import { BaseMessage } from "langchain";

export const KosAgentState = Annotation.Root({
    messages: Annotation<BaseMessage[]>({
        reducer: (x, y) => x.concat(y),
        default: () => []
    }),
    routeTo: Annotation<string | null>({
        reducer: (x, y) => y,
        default: () => null,
    }),
    currentActiveAgent: Annotation<string | null>({
        reducer: (x, y) => y,
        default: () => null,
    }),
    isCurrentAgentFinished: Annotation<boolean>({
        reducer: (x, y) => y,
        default: () => true,
    }),
    msisdn: Annotation<string | null>({ 
        reducer: (x, y) => y ?? x, 
        default: () => null 
    }),
    isAwaitingMsisdn: Annotation<boolean>({ 
        reducer: (x, y) => y ?? x, 
        default: () => false 
    }),
    uiPayload: Annotation<any | null>({ reducer: (x, y) => y, default: () => null }),
})