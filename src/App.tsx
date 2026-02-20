import { useState, useEffect, useCallback } from "react";
import { getApiKey, setApiKey, fetchAllModels } from "./api";
import { useConversations } from "./hooks/useConversations";
import { useMessages } from "./hooks/useMessages";
import { useModelConfig } from "./hooks/useModelConfig";
import { Sidebar } from "./components/layout/Sidebar";
import { ChatArea } from "./components/layout/ChatArea";
import { SettingsModal } from "./components/modals/SettingsModal";
import { ModelManagerModal } from "./components/modals/ModelManagerModal";
import "./App.css";

function App() {
    const [showSettings, setShowSettings] = useState(false);
    const [showModelManager, setShowModelManager] = useState(false);
    const [apiKeyInput, setApiKeyInput] = useState("");
    const [isInitialized, setIsInitialized] = useState(false);

    // Custom hooks
    const {
        selectedProvider,
        selectedModel,
        availableProviders,
        showSelector,
        setShowSelector,
        thinkingEnabled,
        maxTokens,
        thinkingBudgetTokens,
        isAnthropic,
        currentModels,
        currentModelInfo,
        handleProviderChange,
        handleModelChange,
        handleThinkingToggle,
        handleMaxTokensChange,
        handleBudgetChange,
        refreshModels,
    } = useModelConfig();

    const {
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
    } = useConversations(
        selectedProvider,
        selectedModel,
        thinkingEnabled,
        maxTokens,
        thinkingBudgetTokens
    );

    // Update model config hook when active conversation changes
    useEffect(() => {
        if (currentChat && isInitialized) {
            // Sync model config with current chat settings
            // This is a one-way sync when switching conversations
            // You'll need to add setters to useModelConfig if you want this to work both ways
        }
    }, [currentChat, isInitialized]);

    // Initialize API key and providers
    useEffect(() => {
        const init = async () => {
            const savedKey = getApiKey();
            if (savedKey) {
                setApiKeyInput(savedKey);
            }

            try {
                await fetchAllModels(); // Test connection
                setIsInitialized(true);
            } catch (err: any) {
                if (err.message?.includes("API key")) {
                    setShowSettings(true);
                }
            }
        };
        init();
    }, []);

    // Handlers that bridge hooks
    const handleProviderChangeWithUpdate = useCallback(
        (provider: string) => {
            handleProviderChange(provider, activeConvId ? updateChatConfig.bind(null, activeConvId) : undefined);
        },
        [handleProviderChange, activeConvId, updateChatConfig]
    );

    const handleModelChangeWithUpdate = useCallback(
        (model: string) => {
            handleModelChange(model, activeConvId ? updateChatConfig.bind(null, activeConvId) : undefined);
        },
        [handleModelChange, activeConvId, updateChatConfig]
    );

    const handleThinkingToggleWithUpdate = useCallback(
        (enabled: boolean) => {
            handleThinkingToggle(enabled, activeConvId ? updateChatConfig.bind(null, activeConvId) : undefined);
        },
        [handleThinkingToggle, activeConvId, updateChatConfig]
    );

    const handleMaxTokensChangeWithUpdate = useCallback(
        (tokens: number) => {
            handleMaxTokensChange(tokens, activeConvId ? updateChatConfig.bind(null, activeConvId) : undefined);
        },
        [handleMaxTokensChange, activeConvId, updateChatConfig]
    );

    const handleBudgetChangeWithUpdate = useCallback(
        (budget: number | null) => {
            handleBudgetChange(budget, activeConvId ? updateChatConfig.bind(null, activeConvId) : undefined);
        },
        [handleBudgetChange, activeConvId, updateChatConfig]
    );

    const handleTitleUpdate = useCallback(
        (title: string) => {
            if (activeConvId) {
                updateChatConfig(activeConvId, { title });
            }
        },
        [activeConvId, updateChatConfig]
    );

    const { messages, isStreaming, isLoading, sendMessage, deleteMessage: deleteMessageWithCost, stopGeneration, messagesEndRef } = useMessages(
        activeConvId,
        {
            provider: selectedProvider,
            model_id: selectedModel,
            thinking_enabled: thinkingEnabled,
            max_tokens: maxTokens,
            thinking_budget_tokens: thinkingBudgetTokens,
            isAnthropicProvider: isAnthropic,
        },
        handleTitleUpdate,
        refreshConversations,
        currentChat
    );

    const handleSaveSettings = () => {
        setApiKey(apiKeyInput);
        setShowSettings(false);
        fetchAllModels()
            .then(() => setIsInitialized(true))
            .catch((err) => alert("Failed to connect: " + err.message));
    };

    // Handler to refresh models when custom models are changed
    const handleModelsChanged = useCallback(async () => {
        await refreshModels();
    }, [refreshModels]);

    const providerDisplayName = selectedProvider.charAt(0).toUpperCase() + selectedProvider.slice(1);
    const modelDisplayName =
        currentModelInfo?.name || selectedModel.split("/").pop() || selectedModel;

    return (
        <div className="app-layout">
            <Sidebar
                conversations={conversations}
                activeConvId={activeConvId}
                editingConvId={editingConvId}
                editTitle={editTitle}
                hasApiKey={!!getApiKey()}
                onCreateChat={createChat}
                onSelectConv={setActiveConvId}
                onStartEdit={startEditing}
                onDeleteConv={(_e, id) => deleteChat(id)}
                onSaveEdit={(_id) => activeConvId && saveTitle(activeConvId, editTitle)}
                onCancelEdit={cancelEditing}
                onEditChange={setEditTitle}
                onOpenSettings={() => setShowSettings(true)}
                onOpenModelManager={() => setShowModelManager(true)}
            />

            <ChatArea
                activeConvId={activeConvId}
                currentChat={currentChat}
                messages={messages}
                isStreaming={isStreaming}
                isLoading={isLoading}
                editingConvId={editingConvId}
                editTitle={editTitle}
                selectedProvider={selectedProvider}
                selectedModel={selectedModel}
                availableProviders={availableProviders}
                currentModels={currentModels}
                thinkingEnabled={thinkingEnabled}
                maxTokens={maxTokens}
                thinkingBudgetTokens={thinkingBudgetTokens}
                isAnthropicProvider={isAnthropic}
                showModelSelector={showSelector}
                providerDisplayName={providerDisplayName}
                modelDisplayName={modelDisplayName}
                onStartEdit={() => currentChat && startEditing(currentChat)}
                onSaveEdit={() => activeConvId && saveTitle(activeConvId, editTitle)}
                onCancelEdit={cancelEditing}
                onEditChange={setEditTitle}
                onToggleModelSelector={() => setShowSelector(!showSelector)}
                onProviderChange={handleProviderChangeWithUpdate}
                onModelChange={handleModelChangeWithUpdate}
                onThinkingToggle={handleThinkingToggleWithUpdate}
                onMaxTokensChange={handleMaxTokensChangeWithUpdate}
                onBudgetChange={handleBudgetChangeWithUpdate}
                onSendMessage={sendMessage}
                onStopGeneration={stopGeneration}
                onDeleteMessage={deleteMessageWithCost}
                messagesEndRef={messagesEndRef}
            />

            {showSettings && (
                <SettingsModal
                    apiKeyInput={apiKeyInput}
                    onApiKeyChange={setApiKeyInput}
                    onSave={handleSaveSettings}
                    onCancel={() => {
                        setApiKeyInput(getApiKey() || "");
                        setShowSettings(false);
                    }}
                    onOpenModelManager={() => setShowModelManager(true)}
                />
            )}

            {showModelManager && (
                <ModelManagerModal
                    availableProviders={Object.keys(availableProviders)}
                    onClose={() => setShowModelManager(false)}
                    onModelsChanged={handleModelsChanged}
                />
            )}
        </div>
    );
}

export default App;