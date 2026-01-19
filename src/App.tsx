import { useState, useEffect, useRef, FormEvent } from "react";
import { Plus, Send, MessageSquare, Loader2, Sparkles, User as UserIcon } from "lucide-react";
import "./App.css";
import {
    initDB,
    getConversations,
    createConversation,
    getMessages,
    addMessage,
    LocalConversation,
    LocalMessage
} from "./db";

const API_URL = "https://app.idre.live";

function App() {
    const [conversations, setConversations] = useState<LocalConversation[]>([]);
    const [activeConvId, setActiveConvId] = useState<string | null>(null);
    const [messages, setMessages] = useState<LocalMessage[]>([]);
    const [input, setInput] = useState("");
    const [isStreaming, setIsStreaming] = useState(false);

    const [selectedModel, setSelectedModel] = useState("minimax/minimax-m2.1");

    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const setup = async () => {
            try {
                await initDB();
                const data = await getConversations();
                setConversations(data);
            } catch (err) {
                console.error("Database initialization failed", err);
            }
        };
        setup();
    }, []);

    useEffect(() => {
        if (activeConvId) {
            getMessages(activeConvId).then(setMessages);
        }
    }, [activeConvId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleCreateChat = async () => {
        const title = `Chat ${conversations.length + 1}`;
        const newChat = await createConversation(title, selectedModel);
        setConversations([newChat, ...conversations]);
        setActiveConvId(newChat.id);
        setMessages([]);
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !activeConvId || isStreaming) return;

        const userContent = input;
        setInput("");
        setIsStreaming(true);

        const history = await getMessages(activeConvId);
        await addMessage(activeConvId, "user", userContent);

        setMessages(prev => [...prev, {
            id: crypto.randomUUID(),
            conversation_id: activeConvId,
            role: "user",
            content: userContent,
            created_at: new Date().toISOString()
        }]);

        let accumulatedAiContent = "";
        const tempAiId = "temp-ai-id";

        setMessages(prev => [...prev, {
            id: tempAiId,
            conversation_id: activeConvId,
            role: "assistant",
            content: "",
            created_at: new Date().toISOString()
        }]);

        try {
            const response = await fetch(`${API_URL}/chat/stream`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    model_id: selectedModel,
                    content: userContent,
                    history: history
                }),
            });

            if (!response.body) throw new Error("No response body");

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });
                const lines = chunk.split("\n\n");

                for (const line of lines) {
                    if (line.startsWith("data: ")) {
                        try {
                            const data = JSON.parse(line.replace("data: ", ""));
                            if (data.text) {
                                accumulatedAiContent += data.text;
                                setMessages(prev => prev.map(m =>
                                    m.id === tempAiId ? { ...m, content: accumulatedAiContent } : m
                                ));
                            }
                        } catch (e) {}
                    }
                }
            }

            await addMessage(activeConvId, "assistant", accumulatedAiContent);
            const finalMessages = await getMessages(activeConvId);
            setMessages(finalMessages);

        } catch (err) {
            console.error("Connection Error:", err);
            setMessages(prev => prev.map(m =>
                m.id === tempAiId ? { ...m, content: "Error: Failed to reach the backend." } : m
            ));
        } finally {
            setIsStreaming(false);
        }
    };

    const currentChat = conversations.find(c => c.id === activeConvId);
    const modelDisplayName = selectedModel.includes('/')
        ? selectedModel.split('/')[1]
        : selectedModel;

    return (
        <div className="app-layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <button onClick={handleCreateChat} className="new-chat-btn">
                    <Plus size={18} /> New Chat
                </button>
                <div className="conv-list">
                    {conversations.map((conv) => (
                        <div
                            key={conv.id}
                            onClick={() => setActiveConvId(conv.id)}
                            className={`conv-item ${activeConvId === conv.id ? "active" : ""}`}
                        >
                            <div className="conv-item-inner">
                                <MessageSquare size={16} />
                                <span>{conv.title}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </aside>

            {/* Chat Area */}
            <main className="chat-area">
                {activeConvId ? (
                    <>
                        <header className="chat-header">
                            <div className="header-info">
                                <h3>{currentChat?.title}</h3>
                                <span className="model-badge">{modelDisplayName}</span>
                            </div>
                            <select
                                className="model-select"
                                value={selectedModel}
                                onChange={(e) => setSelectedModel(e.target.value)}
                            >
                                <option value="minimax/minimax-m2.1">MiniMax M2.1</option>
                                <option value="gpt-4o">GPT-4o</option>
                                <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</option>
                                <option value="meta-llama/llama-3.1-405b">Llama 3.1 405B</option>
                            </select>
                        </header>

                        <div className="messages-container">
                            {messages.map((msg, idx) => (
                                <div key={msg.id || idx} className={`message ${msg.role}`}>
                                    <div className="message-role">
                                        {msg.role === "assistant" ? <Sparkles size={18} /> : <UserIcon size={18} />}
                                    </div>
                                    <div className="message-content">
                                        {msg.content}
                                        {isStreaming && msg.id === "temp-ai-id" && idx === messages.length - 1 && (
                                            <span className="cursor-blink" />
                                        )}
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>

                        <div className="input-area">
                            <form onSubmit={handleSubmit} className="input-form">
                                <input
                                    className="chat-input"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder={`Message ${modelDisplayName}...`}
                                    disabled={isStreaming}
                                />
                                <button type="submit" className="send-btn" disabled={!input.trim() || isStreaming}>
                                    {isStreaming ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                                </button>
                            </form>
                        </div>
                    </>
                ) : (
                    <div className="empty-state">
                        <div className="empty-state-icon">
                            <Sparkles size={36} />
                        </div>
                        <h2>Welcome to IDRE Chat</h2>
                        <p>
                            Start a new conversation to chat with AI models.
                            Your conversations are stored locally for privacy.
                        </p>
                        <div className="empty-state-hint">
                            Click <code>New Chat</code> in the sidebar to begin
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}

export default App;