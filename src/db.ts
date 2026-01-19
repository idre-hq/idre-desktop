// src/db.ts
import Database from "@tauri-apps/plugin-sql";

// CHANGE THIS LINE: Add 'sqlite:' prefix
const DB_NAME = "sqlite:idre_local.db";

export interface LocalConversation {
    id: string;
    title: string;
    model_id: string;
    created_at: string;
}

export interface LocalMessage {
    id: string;
    conversation_id: string;
    role: "user" | "assistant" | "system";
    content: string;
    created_at: string;
}

// Initialize database and tables
export async function initDB() {
    // Now this will correctly identify as an SQLite connection
    const db = await Database.load(DB_NAME);

    // Create Conversations Table
    await db.execute(`
        CREATE TABLE IF NOT EXISTS conversations (
                                                     id TEXT PRIMARY KEY,
                                                     title TEXT,
                                                     model_id TEXT,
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
                                                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                                                FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
            )
    `);

    return db;
}

// --- Conversations API ---

export async function getConversations(): Promise<LocalConversation[]> {
    const db = await Database.load(DB_NAME);
    // Order by newest first
    return await db.select("SELECT * FROM conversations ORDER BY created_at DESC");
}

export async function createConversation(title: string, model_id: string) {
    const db = await Database.load(DB_NAME);
    const id = crypto.randomUUID();
    await db.execute(
        "INSERT INTO conversations (id, title, model_id) VALUES ($1, $2, $3)",
        [id, title, model_id]
    );
    return { id, title, model_id, created_at: new Date().toISOString() };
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