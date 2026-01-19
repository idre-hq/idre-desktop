// src/types.ts

export interface Message {
    id?: string;
    role: "user" | "assistant" | "system";
    content: string;
    created_at?: string;
    status?: "pending" | "streaming" | "completed" | "error";
}

export interface Schedule {
    id: string;
    cron_expression: string;
    task_instruction: string;
    is_active: boolean;
    next_run_at: string | null;
}

export interface Conversation {
    id: string;
    title: string | null;
    model_id: string;
    system_prompt: string | null;
    created_at: string;
    schedule?: Schedule | null;
}

export interface CreateConversationPayload {
    title?: string;
    model_id: string;
    system_prompt?: string;
}