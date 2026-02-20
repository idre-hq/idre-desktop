import { useState, useEffect, useCallback, useMemo } from "react";
import {
    initDB,
    getConversations,
    createConversation,
    deleteConversation,
    updateConversation,
    LocalConversation,
} from "../db";

export function useConversations(
    selectedProvider: string,
    selectedModel: string,
    thinkingEnabled: boolean,
    maxTokens: number,
    thinkingBudgetTokens: number | null
) {
    const [conversations, setConversations] = useState<LocalConversation[]>([]);
    const [activeConvId, setActiveConvId] = useState<string | null>(null);
    const [editingConvId, setEditingConvId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState("");

    // Initialize DB
    useEffect(() => {
        initDB()
            .then(() => getConversations())
            .then(setConversations)
            .catch(console.error);
    }, []);

    const createChat = useCallback(async () => {
        const title = `Chat ${conversations.length + 1}`;
        const newChat = await createConversation(
            title,
            selectedProvider,
            selectedModel,
            thinkingEnabled,
            maxTokens,
            thinkingBudgetTokens
        );
        setConversations((prev) => [newChat, ...prev]);
        setActiveConvId(newChat.id);
        return newChat.id;
    }, [
        conversations.length,
        selectedProvider,
        selectedModel,
        thinkingEnabled,
        maxTokens,
        thinkingBudgetTokens,
    ]);

    const deleteChat = useCallback(
        async (convId: string) => {
            if (!confirm("Are you sure you want to delete this chat?")) return;

            try {
                await deleteConversation(convId);
                setConversations((prev) => prev.filter((c) => c.id !== convId));

                if (activeConvId === convId) {
                    setActiveConvId(null);
                }
                if (editingConvId === convId) {
                    setEditingConvId(null);
                    setEditTitle("");
                }
            } catch (err) {
                console.error("Failed to delete conversation:", err);
                alert("Failed to delete chat");
            }
        },
        [activeConvId, editingConvId]
    );

    const startEditing = useCallback((conv: LocalConversation) => {
        setEditingConvId(conv.id);
        setEditTitle(conv.title);
    }, []);

    const cancelEditing = useCallback(() => {
        setEditingConvId(null);
        setEditTitle("");
    }, []);

    const saveTitle = useCallback(
        async (convId: string, newTitle: string) => {
            const trimmed = newTitle.trim();
            if (!trimmed) {
                cancelEditing();
                return;
            }

            try {
                await updateConversation(convId, { title: trimmed });
                const updated = await getConversations();
                setConversations(updated);
                setEditingConvId(null);
                setEditTitle("");
            } catch (err) {
                console.error("Failed to update title:", err);
                alert("Failed to rename chat");
            }
        },
        [cancelEditing]
    );

    const updateChatConfig = useCallback(
        async (convId: string, updates: Parameters<typeof updateConversation>[1]) => {
            await updateConversation(convId, updates);
            const updated = await getConversations();
            setConversations(updated);
        },
        []
    );

    const currentChat = useMemo(
        () => conversations.find((c) => c.id === activeConvId),
        [conversations, activeConvId]
    );

    const refreshConversations = useCallback(async () => {
        const data = await getConversations();
        setConversations(data);
    }, []);

    return {
        conversations,
        activeConvId,
        setActiveConvId,
        currentChat,
        editingConvId,
        editTitle,
        setEditTitle,
        createChat,
        deleteChat,
        startEditing,
        cancelEditing,
        saveTitle,
        updateChatConfig,
        refreshConversations,
    };
}