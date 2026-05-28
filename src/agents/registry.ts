import { checkBalanceGraphAgent } from "./check_balance_agent.ts";
import { checkBranchesDetailGraphAgent } from "./check_branches_detail_agent.ts";
import { roomGraphAgent } from "./create_room_agent.ts";
import { checkRoomDetailGraphAgent } from "./check_room_detail_agent.ts";

export const AGENT_REGISTRY: Record<string, any> = {
    "create_room_agent": roomGraphAgent,
    "check_balance_agent": checkBalanceGraphAgent,
    "check_branches_detail_agent": checkBranchesDetailGraphAgent,
    "check_room_detail_agent": checkRoomDetailGraphAgent,
}

export const AVAILABLE_AGENTS = Object.keys(AGENT_REGISTRY);