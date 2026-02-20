// src/db.ts
import Database from "@tauri-apps/plugin-sql";

const DB_NAME = "sqlite:idre_local.db";

export interface LocalConversation {
    id: string;
    title: string;
    provider: string;
    model_id: string;
    created_at: string;
    thinking_enabled: number; // SQLite stores boolean as 0/1
    max_tokens: number | null;
    thinking_budget_tokens: number | null;
    total_cost: number;
}

export interface LocalMessage {
    id: string;
    conversation_id: string;
    role: "user" | "assistant" | "system";
    content: string;
    thinking_content?: string;
    created_at: string;
    // Metrics
    input_tokens?: number;
    output_tokens?: number;
    cost?: number;
}

// Initialize database and tables
export async function initDB() {
    const db = await Database.load(DB_NAME);

    // Create Conversations Table
    await db.execute(`
        CREATE TABLE IF NOT EXISTS conversations (
                                                     id TEXT PRIMARY KEY,
                                                     title TEXT,
                                                     provider TEXT DEFAULT 'openrouter',
                                                     model_id TEXT,
                                                     thinking_enabled INTEGER DEFAULT 0,
                                                     max_tokens INTEGER,
                                                     thinking_budget_tokens INTEGER,
                                                     total_cost REAL DEFAULT 0.0,
                                                     created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Create Messages Table
    await db.execute(`
        CREATE TABLE IF NOT EXISTS messages (
                                                id TEXT PRIMARY KEY,
                                                conversation_id TEXT,
                                                role TEXT,
                                                content TEXT,
                                                thinking_content TEXT,
                                                input_tokens INTEGER DEFAULT 0,
                                                output_tokens INTEGER DEFAULT 0,
                                                cost REAL DEFAULT 0.0,
                                                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                                FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
            )
    `);

    // Create Settings Table
    await db.execute(`
        CREATE TABLE IF NOT EXISTS settings (
                                                key TEXT PRIMARY KEY,
                                                value TEXT,
                                                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Create Model Settings Table - stores per-model configuration
    await db.execute(`
        CREATE TABLE IF NOT EXISTS model_settings (
                                                      provider TEXT,
                                                      model_id TEXT,
                                                      thinking_enabled INTEGER DEFAULT 0,
                                                      max_tokens INTEGER DEFAULT 4096,
                                                      thinking_budget_tokens INTEGER,
                                                      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                                      PRIMARY KEY (provider, model_id)
        )
    `);

    // Create index on conversation_id for faster message queries
    await db.execute(`
        CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id)
    `);

    // --- MIGRATIONS ---
    // These run safely even if columns exist (try/catch blocks)

    try {
        await db.execute(`ALTER TABLE conversations ADD COLUMN provider TEXT DEFAULT 'openrouter'`);
    } catch (e) {}

    try {
        await db.execute(`ALTER TABLE conversations ADD COLUMN thinking_enabled INTEGER DEFAULT 0`);
    } catch (e) {}

    try {
        await db.execute(`ALTER TABLE conversations ADD COLUMN max_tokens INTEGER`);
    } catch (e) {}

    try {
        await db.execute(`ALTER TABLE conversations ADD COLUMN thinking_budget_tokens INTEGER`);
    } catch (e) {}

    try {
        await db.execute(`ALTER TABLE conversations ADD COLUMN total_cost REAL DEFAULT 0.0`);
    } catch (e) {}

    try {
        await db.execute(`ALTER TABLE messages ADD COLUMN thinking_content TEXT`);
    } catch (e) {}

    try {
        await db.execute(`ALTER TABLE messages ADD COLUMN input_tokens INTEGER DEFAULT 0`);
    } catch (e) {}

    try {
        await db.execute(`ALTER TABLE messages ADD COLUMN output_tokens INTEGER DEFAULT 0`);
    } catch (e) {}

    try {
        await db.execute(`ALTER TABLE messages ADD COLUMN cost REAL DEFAULT 0.0`);
    } catch (e) {}

    return db;
}

// --- Conversations API ---

export async function getConversations(): Promise<LocalConversation[]> {
    const db = await Database.load(DB_NAME);
    return await db.select("SELECT * FROM conversations ORDER BY created_at DESC");
}

export async function createConversation(
    title: string,
    provider: string,
    model_id: string,
    thinking_enabled: boolean = false,
    max_tokens: number | null = null,
    thinking_budget_tokens: number | null = null
): Promise<LocalConversation> {
    const db = await Database.load(DB_NAME);
    const id = crypto.randomUUID();
    await db.execute(
        "INSERT INTO conversations (id, title, provider, model_id, thinking_enabled, max_tokens, thinking_budget_tokens, total_cost) VALUES ($1, $2, $3, $4, $5, $6, $7, 0.0)",
        [id, title, provider, model_id, thinking_enabled ? 1 : 0, max_tokens, thinking_budget_tokens]
    );
    return {
        id,
        title,
        provider,
        model_id,
        thinking_enabled: thinking_enabled ? 1 : 0,
        max_tokens,
        thinking_budget_tokens,
        total_cost: 0.0,
        created_at: new Date().toISOString()
    };
}

export async function updateConversation(
    id: string,
    updates: {
        title?: string;
        provider?: string;
        model_id?: string;
        thinking_enabled?: boolean;
        max_tokens?: number | null;
        thinking_budget_tokens?: number | null;
        total_cost?: number;
    }
) {
    const db = await Database.load(DB_NAME);
    const setParts: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.title !== undefined) {
        setParts.push(`title = $${paramIndex++}`);
        values.push(updates.title);
    }
    if (updates.provider !== undefined) {
        setParts.push(`provider = $${paramIndex++}`);
        values.push(updates.provider);
    }
    if (updates.model_id !== undefined) {
        setParts.push(`model_id = $${paramIndex++}`);
        values.push(updates.model_id);
    }
    if (updates.thinking_enabled !== undefined) {
        setParts.push(`thinking_enabled = $${paramIndex++}`);
        values.push(updates.thinking_enabled ? 1 : 0);
    }
    if (updates.max_tokens !== undefined) {
        setParts.push(`max_tokens = $${paramIndex++}`);
        values.push(updates.max_tokens);
    }
    if (updates.thinking_budget_tokens !== undefined) {
        setParts.push(`thinking_budget_tokens = $${paramIndex++}`);
        values.push(updates.thinking_budget_tokens);
    }
    if (updates.total_cost !== undefined) {
        setParts.push(`total_cost = $${paramIndex++}`);
        values.push(updates.total_cost);
    }

    if (setParts.length === 0) return;

    values.push(id);
    await db.execute(
        `UPDATE conversations SET ${setParts.join(", ")} WHERE id = $${paramIndex}`,
        values
    );
}

// --- Messages API ---

export async function getMessages(conversationId: string): Promise<LocalMessage[]> {
    const db = await Database.load(DB_NAME);
    return await db.select(
        "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC",
        [conversationId]
    );
}

export async function addMessage(
    conversationId: string,
    role: string,
    content: string
) {
    const db = await Database.load(DB_NAME);
    const id = crypto.randomUUID();
    await db.execute(
        "INSERT INTO messages (id, conversation_id, role, content) VALUES ($1, $2, $3, $4)",
        [id, conversationId, role, content]
    );
    return { id, role, content };
}

// --- Delete API ---

export async function deleteConversation(id: string): Promise<void> {
    const db = await Database.load(DB_NAME);
    // Cascade delete will handle messages due to FOREIGN KEY with ON DELETE CASCADE
    await db.execute("DELETE FROM conversations WHERE id = $1", [id]);
}

export async function deleteMessage(id: string): Promise<void> {
    const db = await Database.load(DB_NAME);
    await db.execute("DELETE FROM messages WHERE id = $1", [id]);
}

export async function saveAiMessage(
    conversationId: string,
    content: string,
    thinkingContent: string,
    metrics?: { input: number; output: number; cost: number }
) {
    const db = await Database.load(DB_NAME);
    const id = crypto.randomUUID();

    const input = metrics?.input || 0;
    const output = metrics?.output || 0;
    const cost = metrics?.cost || 0.0;

    await db.execute(
        `INSERT INTO messages
         (id, conversation_id, role, content, thinking_content, input_tokens, output_tokens, cost)
         VALUES ($1, $2, 'assistant', $3, $4, $5, $6, $7)`,
        [id, conversationId, content, thinkingContent, input, output, cost]
    );

    // Update conversation total cost if a cost was incurred
    if (cost > 0) {
        await db.execute(
            `UPDATE conversations SET total_cost = total_cost + $1 WHERE id = $2`,
            [cost, conversationId]
        );
    }

    return {
        id,
        role: "assistant",
        content,
        thinking_content: thinkingContent,
        input_tokens: input,
        output_tokens: output,
        cost
    };
}

// --- Settings API ---

export async function getSetting(key: string): Promise<string | null> {
    const db = await Database.load(DB_NAME);
    const result = await db.select<{ value: string }[]>(
        "SELECT value FROM settings WHERE key = $1",
        [key]
    );
    return result[0]?.value || null;
}

export async function setSetting(key: string, value: string): Promise<void> {
    const db = await Database.load(DB_NAME);
    await db.execute(
        `INSERT INTO settings (key, value, updated_at) 
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT(key) DO UPDATE SET 
             value = excluded.value, 
             updated_at = excluded.updated_at`,
        [key, value]
    );
}

// --- Model Settings API ---

export interface ModelSettings {
    thinking_enabled: boolean;
    max_tokens: number;
    thinking_budget_tokens: number | null;
}

export async function getModelSettings(provider: string, model_id: string): Promise<ModelSettings | null> {
    const db = await Database.load(DB_NAME);
    const result = await db.select<{
        thinking_enabled: number;
        max_tokens: number;
        thinking_budget_tokens: number | null;
    }[]>(
        "SELECT thinking_enabled, max_tokens, thinking_budget_tokens FROM model_settings WHERE provider = $1 AND model_id = $2",
        [provider, model_id]
    );

    if (result.length === 0) {
        return null;
    }

    return {
        thinking_enabled: result[0].thinking_enabled === 1,
        max_tokens: result[0].max_tokens,
        thinking_budget_tokens: result[0].thinking_budget_tokens
    };
}

export async function saveModelSettings(
    provider: string,
    model_id: string,
    settings: ModelSettings
): Promise<void> {
    const db = await Database.load(DB_NAME);
    await db.execute(
        `INSERT INTO model_settings (provider, model_id, thinking_enabled, max_tokens, thinking_budget_tokens, updated_at)
         VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
         ON CONFLICT(provider, model_id) DO UPDATE SET
             thinking_enabled = excluded.thinking_enabled,
             max_tokens = excluded.max_tokens,
             thinking_budget_tokens = excluded.thinking_budget_tokens,
             updated_at = excluded.updated_at`,
        [
            provider,
            model_id,
            settings.thinking_enabled ? 1 : 0,
            settings.max_tokens,
            settings.thinking_budget_tokens
        ]
    );
}
