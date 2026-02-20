// src/api.ts
import { ModelInfo, AIModel, AIModelCreate } from "./types";

const API_URL = "https://app.idre.live";
const API_KEY_STORAGE_KEY = "idre_api_key";

export interface ProvidersResponse {
    providers: {
        [key: string]: ModelInfo[];
    };
}

/**
 * Get the stored API key from localStorage
 */
export function getApiKey(): string | null {
    return localStorage.getItem(API_KEY_STORAGE_KEY);
}

/**
 * Set the API key in localStorage
 */
export function setApiKey(key: string): void {
    if (key.trim()) {
        localStorage.setItem(API_KEY_STORAGE_KEY, key.trim());
    } else {
        localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
}

/**
 * Clear the stored API key
 */
export function clearApiKey(): void {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
}

/**
 * Get default headers including API key if set
 */
function getHeaders(): HeadersInit {
    const headers: HeadersInit = {
        "Content-Type": "application/json",
    };
    
    const apiKey = getApiKey();
    if (apiKey) {
        headers["X-API-Key"] = apiKey;
    }
    
    return headers;
}

export async function fetchProviders(): Promise<string[]> {
    const response = await fetch(`${API_URL}/providers`, {
        headers: getHeaders(),
    });
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Invalid or missing API key. Please check your API key in settings.");
        }
        throw new Error("Failed to fetch providers");
    }
    return response.json();
}

export async function fetchProviderModels(provider: string): Promise<ModelInfo[]> {
    const response = await fetch(`${API_URL}/providers/${provider}/models`, {
        headers: getHeaders(),
    });
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Invalid or missing API key. Please check your API key in settings.");
        }
        throw new Error(`Failed to fetch models for ${provider}`);
    }
    return response.json();
}

export async function fetchAllModels(): Promise<ProvidersResponse> {
    const response = await fetch(`${API_URL}/models`, {
        headers: getHeaders(),
    });
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Invalid or missing API key. Please check your API key in settings.");
        }
        throw new Error("Failed to fetch all models");
    }
    return response.json();
}

export interface StreamChatParams {
    provider: string;
    model_id: string;
    content: string;
    history: Array<{ role: string; content: string }>;
    system_prompt?: string;
    thinking_enabled?: boolean;
    max_tokens?: number | null;
    thinking_budget_tokens?: number | null;
    is_first_message?: boolean;
}

export async function streamChat(params: StreamChatParams, signal?: AbortSignal): Promise<Response> {
    return fetch(`${API_URL}/chat/stream`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(params),
        signal,
    });
}

// --- Custom Model Management API ---

export async function fetchCustomModels(provider?: string): Promise<AIModel[]> {
    const url = provider 
        ? `${API_URL}/models/custom?provider=${encodeURIComponent(provider)}`
        : `${API_URL}/models/custom`;
    
    const response = await fetch(url, {
        headers: getHeaders(),
    });
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Invalid or missing API key");
        }
        throw new Error("Failed to fetch custom models");
    }
    return response.json();
}

export async function createCustomModel(model: AIModelCreate): Promise<AIModel> {
    const response = await fetch(`${API_URL}/models`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(model),
    });
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Invalid or missing API key");
        }
        const error = await response.json();
        throw new Error(error.detail || "Failed to create model");
    }
    return response.json();
}

export async function updateCustomModel(modelId: string, updates: Partial<AIModelCreate>): Promise<AIModel> {
    const response = await fetch(`${API_URL}/models/custom/${modelId}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(updates),
    });
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Invalid or missing API key");
        }
        const error = await response.json();
        throw new Error(error.detail || "Failed to update model");
    }
    return response.json();
}

export async function deleteCustomModel(modelId: string): Promise<{ status: string; message: string }> {
    const response = await fetch(`${API_URL}/models/custom/${modelId}`, {
        method: "DELETE",
        headers: getHeaders(),
    });
    if (!response.ok) {
        if (response.status === 401) {
            throw new Error("Invalid or missing API key");
        }
        const error = await response.json();
        throw new Error(error.detail || "Failed to delete model");
    }
    return response.json();
}
