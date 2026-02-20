// src/types.ts

export interface Message {
    id?: string;
    role: "user" | "assistant" | "system";
    content: string;
    created_at?: string;
    status?: "pending" | "streaming" | "completed" | "error";
    // New fields
    input_tokens?: number;
    output_tokens?: number;
    cost?: number;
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
    provider: string;
    model_id: string;
    system_prompt: string | null;
    created_at: string;
    // Thinking
    thinking_enabled: boolean;
    max_tokens: number | null;
    thinking_budget_tokens: number | null;
    // Cost
    total_cost: number;
}


export interface CreateConversationPayload {
    title?: string;
    provider: string;
    model_id: string;
    system_prompt?: string;
    // Thinking configuration
    thinking_enabled?: boolean;
    max_tokens?: number | null;
    thinking_budget_tokens?: number | null;
}

export interface ModelInfo {
    id: string;
    name: string;
    context_length?: number;
    provider?: string;
    is_custom?: boolean;
    supports_thinking?: boolean;
    max_tokens?: number;
    input_price?: number;
    output_price?: number;
}

export interface ProviderInfo {
    name: string;
    models: ModelInfo[];
}

// Custom Model Management Types
export interface AIModel {
    id: string;
    provider: string;
    model_id: string;
    name: string;
    context_length?: number;
    input_price?: number;
    output_price?: number;
    supports_thinking?: boolean;
    max_tokens?: number;
    extra_metadata?: string;
    is_active?: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface AIModelCreate {
    provider: string;
    model_id: string;
    name: string;
    context_length?: number;
    input_price?: number;
    output_price?: number;
    supports_thinking?: boolean;
    max_tokens?: number;
    extra_metadata?: string;
    is_active?: boolean;
}