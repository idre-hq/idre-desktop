import { useEffect, useState, useCallback, useRef } from "react";
import { LocalConversation, LocalMessage } from "../../db";
import { ModelInfo } from "../../types";
import { ChatHeader } from "../chat/ChatHeader";
import { ModelSelector } from "../chat/ModelSelector";
import { MessagesList } from "../chat/MessagesList";
import { EmptyState } from "../chat/EmptyState";
import { ChatInput } from "./ChatInput.tsx";
import { SearchBar } from "../chat/SearchBar";

interface ChatAreaProps {
    activeConvId: string | null;
    currentChat: LocalConversation | undefined;
    messages: LocalMessage[];
    isStreaming: boolean;
    isLoading: boolean;
    editingConvId: string | null;
    editTitle: string;
    selectedProvider: string;
    selectedModel: string;
    availableProviders: { [key: string]: ModelInfo[] };
    currentModels: ModelInfo[];
    thinkingEnabled: boolean;
    maxTokens: number;
    thinkingBudgetTokens: number | null;
    isAnthropicProvider: boolean;
    showModelSelector: boolean;
    providerDisplayName: string;
    modelDisplayName: string;
    onStartEdit: () => void;
    onSaveEdit: () => void;
    onCancelEdit: () => void;
    onEditChange: (value: string) => void;
    onToggleModelSelector: () => void;
    onProviderChange: (provider: string) => void;
    onModelChange: (model: string) => void;
    onThinkingToggle: (enabled: boolean) => void;
    onMaxTokensChange: (tokens: number) => void;
    onBudgetChange: (budget: number | null) => void;
    onSendMessage: (content: string) => void;
    onStopGeneration: () => void;
    onDeleteMessage: (id: string, cost?: number) => void;
    messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

export function ChatArea({
                             activeConvId,
                             currentChat,
                             messages,
                             isStreaming,
                             isLoading,
                             editingConvId,
                             editTitle,
                             selectedProvider,
                             selectedModel,
                             availableProviders,
                             currentModels,
                             thinkingEnabled,
                             maxTokens,
                             thinkingBudgetTokens,
                             isAnthropicProvider,
                             showModelSelector,
                             providerDisplayName,
                             modelDisplayName,
                             onStartEdit,
                             onSaveEdit,
                             onCancelEdit,
                             onEditChange,
                             onToggleModelSelector,
                             onProviderChange,
                             onModelChange,
                             onThinkingToggle,
                             onMaxTokensChange,
                             onBudgetChange,
                             onSendMessage,
                             onStopGeneration,
                             onDeleteMessage,
                             messagesEndRef,
                         }: ChatAreaProps) {

    const [showSearch, setShowSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
    const [matches, setMatches] = useState<{msgId: string; occurrenceIndex: number}[]>([]);
    const prevMessageCountRef = useRef(messages.length);

    // Calculate search matches
    useEffect(() => {
        if (!searchQuery.trim()) {
            setMatches([]);
            setCurrentMatchIndex(0);
            return;
        }

        const newMatches: {msgId: string; occurrenceIndex: number}[] = [];
        const lowerQuery = searchQuery.toLowerCase();

        messages.forEach((msg) => {
            const content = msg.content;
            if (!content) return;

            const lowerContent = content.toLowerCase();
            let index = 0;
            let occurrenceCount = 0;

            while ((index = lowerContent.indexOf(lowerQuery, index)) !== -1) {
                newMatches.push({
                    msgId: msg.id,
                    occurrenceIndex: occurrenceCount
                });
                occurrenceCount++;
                index += lowerQuery.length;
            }
        });

        setMatches(newMatches);
        setCurrentMatchIndex(prev => prev >= newMatches.length ? 0 : prev);
    }, [messages, searchQuery]);

    const scrollToMatch = useCallback((globalIndex: number) => {
        if (matches.length === 0) return;

        let newIndex = globalIndex;
        if (newIndex >= matches.length) newIndex = 0;
        if (newIndex < 0) newIndex = matches.length - 1;

        setCurrentMatchIndex(newIndex);
        const { msgId, occurrenceIndex } = matches[newIndex];

        setTimeout(() => {
            const msgEl = document.getElementById(`msg-${msgId}`);
            if (!msgEl) return;

            const allMarks = msgEl.querySelectorAll('mark.search-highlight');
            allMarks.forEach(mark => mark.classList.remove('active'));

            const targetMark = allMarks[occurrenceIndex];
            if (targetMark) {
                targetMark.scrollIntoView({ behavior: 'smooth', block: 'center' });
                targetMark.classList.add('active');
            } else {
                msgEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 50);
    }, [matches]);

    const handleNext = () => scrollToMatch(currentMatchIndex + 1);
    const handlePrev = () => scrollToMatch(currentMatchIndex - 1);

    // Handle Ctrl+F
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                e.preventDefault();
                setShowSearch(true);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Scroll to first match when search opens
    useEffect(() => {
        if (showSearch && matches.length > 0) {
            scrollToMatch(0);
        }
    }, [showSearch, matches.length]);

    // Auto-scroll to bottom only when a NEW message is added (count increases)
    // Not during streaming when existing message content updates
    useEffect(() => {
        const currentCount = messages.length;
        const prevCount = prevMessageCountRef.current;

        // Only scroll if message count increased (new message added)
        if (currentCount > prevCount && !showSearch && messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }

        // Update the ref for next comparison
        prevMessageCountRef.current = currentCount;
    }, [messages, messagesEndRef, showSearch]);

    const handleCloseSearch = () => {
        setShowSearch(false);
        setSearchQuery("");
        document.querySelectorAll('mark.search-highlight.active').forEach(el => {
            el.classList.remove('active');
        });
    };

    // Handle sending message - close search and force scroll to bottom
    const handleSendMessage = useCallback((content: string) => {
        // Close search first
        if (showSearch) {
            setShowSearch(false);
            setSearchQuery("");
        }

        // Call the actual send function
        onSendMessage(content);

        // Force scroll to bottom after DOM updates (wait for React to render the new message)
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
            });
        });
    }, [onSendMessage, showSearch, messagesEndRef]);

    if (!activeConvId) {
        return (
            <main className="chat-area">
                <EmptyState availableProviders={availableProviders} />
            </main>
        );
    }

    return (
        <main className="chat-area">
            <ChatHeader
                currentChat={currentChat}
                isEditing={editingConvId === activeConvId}
                editTitle={editTitle}
                providerDisplayName={providerDisplayName}
                modelDisplayName={modelDisplayName}
                thinkingEnabled={thinkingEnabled}
                isAnthropicProvider={isAnthropicProvider}
                onStartEdit={onStartEdit}
                onSaveEdit={onSaveEdit}
                onCancelEdit={onCancelEdit}
                onEditChange={onEditChange}
                onToggleModelSelector={onToggleModelSelector}
            />

            {showSearch && (
                <SearchBar
                    query={searchQuery}
                    onQueryChange={setSearchQuery}
                    onNext={handleNext}
                    onPrev={handlePrev}
                    onClose={handleCloseSearch}
                    currentMatch={matches.length > 0 ? currentMatchIndex + 1 : 0}
                    totalMatches={matches.length}
                />
            )}

            {showModelSelector && (
                <ModelSelector
                    selectedProvider={selectedProvider}
                    selectedModel={selectedModel}
                    availableProviders={availableProviders}
                    currentModels={currentModels}
                    thinkingEnabled={thinkingEnabled}
                    maxTokens={maxTokens}
                    thinkingBudgetTokens={thinkingBudgetTokens}
                    isAnthropicProvider={isAnthropicProvider}
                    onProviderChange={onProviderChange}
                    onModelChange={onModelChange}
                    onThinkingToggle={onThinkingToggle}
                    onMaxTokensChange={onMaxTokensChange}
                    onBudgetChange={onBudgetChange}
                />
            )}

            {isLoading ? (
                <div className="messages-loading">
                    <div className="loading-spinner"></div>
                    <span>Loading messages...</span>
                </div>
            ) : (
                <MessagesList
                    messages={messages}
                    isStreaming={isStreaming}
                    searchQuery={showSearch ? searchQuery : undefined}
                    messagesEndRef={messagesEndRef}
                    onDeleteMessage={onDeleteMessage}
                />
            )}

            <ChatInput
                onSubmit={handleSendMessage}
                onStop={onStopGeneration}
                isStreaming={isStreaming}
                placeholder={`Message ${modelDisplayName}...`}
            />
        </main>
    );
}