import { Annotation } from "@langchain/langgraph";
import { BaseMessage } from "langchain";

export const DefaultState = Annotation.Root({
    messages: Annotation<BaseMessage[]>({
        reducer: (x, y) => x.concat(y),
        default: () => []
    })
})