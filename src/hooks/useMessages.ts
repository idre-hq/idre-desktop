import { useState, useEffect, useCallback, useRef } from "react";
import {
    getMessages,
    addMessage,
    saveAiMessage,
    deleteMessage as deleteMessageFromDB,
    updateConversation,
    LocalMessage
} from "../db";
import { streamChat } from "../api";

interface StreamParams {
    provider: string;
    model_id: string;
    thinking_enabled: boolean;
    max_tokens: number;
    thinking_budget_tokens: number | null;
    isAnthropicProvider: boolean;
}

export function useMessages(
    activeConvId: string | null,
    streamParams: StreamParams,
    onTitleUpdate: (title: string) => void,
    onCostUpdate: () => void,
    currentChat?: { total_cost: number } | null
) {
    const [messages, setMessages] = useState<LocalMessage[]>([]);
    const [isStreaming, setIsStreaming] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    // Load messages when conversation changes
    useEffect(() => {
        if (activeConvId) {
            setIsLoading(true);
            getMessages(activeConvId)
                .then(setMessages)
                .finally(() => setIsLoading(false));
        } else {
            setMessages([]);
            setIsLoading(false);
        }

        // Cleanup: abort any ongoing stream when changing conversations
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
                abortControllerRef.current = null;
            }
        };
    }, [activeConvId]);

    const stopGeneration = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
    }, []);

    const sendMessage = useCallback(
        async (content: string) => {
            if (!activeConvId || isStreaming) return;

            setIsStreaming(true);
            abortControllerRef.current = new AbortController();

            const history = await getMessages(activeConvId);

            // Add user message
            const savedMessage = await addMessage(activeConvId, "user", content);
            setMessages((prev) => [
                ...prev,
                {
                    id: savedMessage.id,
                    conversation_id: activeConvId,
                    role: "user",
                    content,
                    created_at: new Date().toISOString(),
                },
            ]);

            const tempAiId = "temp-ai-id";
            let accumulatedContent = "";
            let accumulatedThinking = "";
            let inputTokens = 0;
            let outputTokens = 0;
            let cost = 0;

            // Add placeholder AI message
            setMessages((prev) => [
                ...prev,
                {
                    id: tempAiId,
                    conversation_id: activeConvId,
                    role: "assistant",
                    content: "",
                    thinking_content: "",
                    created_at: new Date().toISOString(),
                    input_tokens: 0,
                    output_tokens: 0,
                    cost: 0,
                },
            ]);

            try {
                const response = await streamChat({
                    provider: streamParams.provider,
                    model_id: streamParams.model_id,
                    content,
                    history: history.map((m) => ({ role: m.role, content: m.content })),
                    thinking_enabled: streamParams.thinking_enabled && streamParams.isAnthropicProvider,
                    max_tokens: streamParams.max_tokens,
                    thinking_budget_tokens:
                        streamParams.thinking_enabled && streamParams.isAnthropicProvider
                            ? streamParams.thinking_budget_tokens || undefined
                            : undefined,
                    is_first_message: history.length === 0,
                }, abortControllerRef.current.signal);

                if (!response.body) throw new Error("No response body");

                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let buffer = "";

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const parts = buffer.split("\n\n");
                    buffer = parts.pop() || "";

                    for (const part of parts) {
                        const line = part.trim();
                        if (line.startsWith("data: ")) {
                            try {
                                const data = JSON.parse(line.substring(6));

                                if (data.type === "thinking") {
                                    accumulatedThinking += data.content;
                                } else if (data.type === "usage") {
                                    inputTokens += data.input_tokens || 0;
                                    outputTokens += data.output_tokens || 0;
                                } else if (data.type === "cost_update") {
                                    cost = data.cost;
                                    inputTokens = data.input_tokens;
                                    outputTokens = data.output_tokens;
                                } else if (data.type === "title_update" && data.title) {
                                    onTitleUpdate(data.title);
                                } else {
                                    accumulatedContent += data.content || data.text || "";
                                }

                                setMessages((prev) =>
                                    prev.map((m) =>
                                        m.id === tempAiId
                                            ? {
                                                ...m,
                                                content: accumulatedContent,
                                                thinking_content: accumulatedThinking,
                                                input_tokens: inputTokens,
                                                output_tokens: outputTokens,
                                                cost,
                                            }
                                            : m
                                    )
                                );
                            } catch (e) {
                                console.warn("Failed to parse SSE:", line);
                            }
                        }
                    }
                }

                // Save to DB
                const saved = await saveAiMessage(
                    activeConvId,
                    accumulatedContent,
                    accumulatedThinking,
                    { input: inputTokens, output: outputTokens, cost }
                );

                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === tempAiId
                            ? {
                                ...m,
                                id: saved.id,
                                content: accumulatedContent,
                                thinking_content: accumulatedThinking,
                                input_tokens: inputTokens,
                                output_tokens: outputTokens,
                                cost,
                            }
                            : m
                    )
                );

                onCostUpdate();
            } catch (err: any) {
                // Handle user abort
                if (err.name === 'AbortError' || err.message?.includes('aborted')) {
                    // Save partial message if any content was generated
                    if (accumulatedContent || accumulatedThinking) {
                        try {
                            const saved = await saveAiMessage(
                                activeConvId,
                                accumulatedContent,
                                accumulatedThinking,
                                { input: inputTokens, output: outputTokens, cost }
                            );
                            setMessages((prev) =>
                                prev.map((m) =>
                                    m.id === tempAiId
                                        ? { ...m, id: saved.id, content: accumulatedContent, thinking_content: accumulatedThinking, input_tokens: inputTokens, output_tokens: outputTokens, cost }
                                        : m
                                )
                            );
                            onCostUpdate();
                        } catch (saveErr) {
                            console.error("Failed to save partial message:", saveErr);
                        }
                    } else {
                        // Remove temp message if nothing was generated
                        setMessages((prev) => prev.filter((m) => m.id !== tempAiId));
                    }
                } else {
                    console.error("Streaming error:", err);
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.id === tempAiId
                                ? { ...m, content: `Error: Failed to reach backend. (${err})` }
                                : m
                        )
                    );
                }
            } finally {
                setIsStreaming(false);
                abortControllerRef.current = null;
            }
        },
        [activeConvId, isStreaming, streamParams, onTitleUpdate, onCostUpdate]
    );

    const deleteMessage = useCallback(async (messageId: string, messageCost?: number) => {
        if (!activeConvId) return;

        try {
            // Delete from DB
            await deleteMessageFromDB(messageId);

            // Update conversation cost if message had a cost
            if (messageCost && messageCost > 0 && currentChat) {
                const newTotal = Math.max(0, (currentChat.total_cost || 0) - messageCost);
                await updateConversation(activeConvId, { total_cost: newTotal });
                onCostUpdate(); // Refresh sidebar
            }

            // Update local state
            setMessages(prev => prev.filter(m => m.id !== messageId));
        } catch (err) {
            console.error("Failed to delete message:", err);
            alert("Failed to delete message");
        }
    }, [activeConvId, currentChat, onCostUpdate]);

    return {
        messages,
        isStreaming,
        isLoading,
        sendMessage,
        deleteMessage,
        stopGeneration,
        messagesEndRef,
    };
}
