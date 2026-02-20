import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { fetchAllModels } from "../api";
import { getSetting, setSetting } from "../db";
import { ModelInfo } from "../types";

// Provider-specific default max tokens
const PROVIDER_DEFAULT_MAX_TOKENS: Record<string, number> = {
    anthropic: 4096,
    moonshot: 100000,  // kimi-k2.5 supports up to 100K output tokens
    openai: 4096,
    gemini: 8192,
    openrouter: 4096,
};

// Setting keys for persistence
const SETTINGS_KEYS = {
    PROVIDER: "selected_provider",
    MODEL_FOR_PROVIDER: (provider: string) => `model_provider_${provider}`,
} as const;

export function useModelConfig() {
    const [selectedProvider, setSelectedProvider] = useState("openrouter");
    const [selectedModel, setSelectedModel] = useState("openai/gpt-4o");
    const [availableProviders, setAvailableProviders] = useState<{
        [key: string]: ModelInfo[];
    }>({});
    const [showSelector, setShowSelector] = useState(false);
    const [isLoadingSettings, setIsLoadingSettings] = useState(true);

    // Thinking configuration
    const [thinkingEnabled, setThinkingEnabled] = useState(false);
    const [maxTokens, setMaxTokens] = useState(4096);
    const [thinkingBudgetTokens, setThinkingBudgetTokens] = useState<number | null>(null);

    // Track if providers have been loaded
    const providersLoadedRef = useRef(false);

    // Load providers and saved settings on mount
    useEffect(() => {
        const init = async () => {
            try {
                const data = await fetchAllModels();
                setAvailableProviders(data.providers);
                providersLoadedRef.current = true;

                // Load saved provider
                const savedProvider = await getSetting(SETTINGS_KEYS.PROVIDER);

                // Determine provider to use
                let providerToUse = "openrouter";
                if (savedProvider && data.providers[savedProvider]) {
                    providerToUse = savedProvider;
                }

                // Load the model specifically for this provider
                const savedModelForProvider = await getSetting(SETTINGS_KEYS.MODEL_FOR_PROVIDER(providerToUse));

                // Determine model to use
                let modelToUse = data.providers[providerToUse]?.[0]?.id;
                if (savedModelForProvider) {
                    // Check if saved model exists in the provider's models
                    const providerModels = data.providers[providerToUse] || [];
                    const modelExists = providerModels.some((m: ModelInfo) => m.id === savedModelForProvider);
                    if (modelExists) {
                        modelToUse = savedModelForProvider;
                    }
                }

                setSelectedProvider(providerToUse);
                if (modelToUse) {
                    setSelectedModel(modelToUse);
                }

                // Set provider-specific default max tokens
                const providerDefaultMaxTokens = PROVIDER_DEFAULT_MAX_TOKENS[providerToUse] || 4096;
                setMaxTokens(providerDefaultMaxTokens);
            } catch (err) {
                console.error("Failed to initialize model config:", err);
                if ((err as Error).message?.includes("API key")) {
                    // Let App handle settings modal
                }
            } finally {
                setIsLoadingSettings(false);
            }
        };

        init();
    }, []);

    // Save provider when it changes
    useEffect(() => {
        if (!isLoadingSettings && providersLoadedRef.current) {
            setSetting(SETTINGS_KEYS.PROVIDER, selectedProvider).catch((err) => {
                console.error("Failed to save provider setting:", err);
            });
        }
    }, [selectedProvider, isLoadingSettings]);

    // Save model for current provider when it changes
    useEffect(() => {
        if (!isLoadingSettings && providersLoadedRef.current) {
            setSetting(SETTINGS_KEYS.MODEL_FOR_PROVIDER(selectedProvider), selectedModel).catch((err) => {
                console.error("Failed to save model setting:", err);
            });
        }
    }, [selectedModel, selectedProvider, isLoadingSettings]);

    const isAnthropic = selectedProvider === "anthropic";

    // Get default max tokens for current provider
    const getDefaultMaxTokens = useCallback((provider: string) => {
        return PROVIDER_DEFAULT_MAX_TOKENS[provider] || 4096;
    }, []);

    const currentModels = useMemo(
        () => availableProviders[selectedProvider] || [],
        [availableProviders, selectedProvider]
    );

    const currentModelInfo = useMemo(
        () => currentModels.find((m) => m.id === selectedModel),
        [currentModels, selectedModel]
    );

    const handleProviderChange = useCallback(
        async (provider: string, updateCallback?: (updates: any) => Promise<void>) => {
            setSelectedProvider(provider);

            // Load saved model for this provider
            const savedModelForProvider = await getSetting(SETTINGS_KEYS.MODEL_FOR_PROVIDER(provider));
            const models = availableProviders[provider];

            let modelToUse: string | undefined;
            if (savedModelForProvider && models?.some((m: ModelInfo) => m.id === savedModelForProvider)) {
                // Use saved model if it exists
                modelToUse = savedModelForProvider;
            } else if (models?.length > 0) {
                // Fall back to first model
                modelToUse = models[0].id;
            }

            if (modelToUse) {
                setSelectedModel(modelToUse);
            }

            // Set provider-specific default max tokens
            const providerDefaultMaxTokens = getDefaultMaxTokens(provider);
            setMaxTokens(providerDefaultMaxTokens);

            if (provider !== "anthropic") {
                setThinkingEnabled(false);
                setThinkingBudgetTokens(null);
            }

            if (updateCallback) {
                await updateCallback({
                    provider,
                    model_id: modelToUse || "",
                    thinking_enabled: provider === "anthropic" ? thinkingEnabled : false,
                    max_tokens: providerDefaultMaxTokens,
                    thinking_budget_tokens: null,
                });
            }
        },
        [availableProviders, thinkingEnabled, getDefaultMaxTokens]
    );

    const handleModelChange = useCallback(
        async (modelId: string, updateCallback?: (updates: any) => Promise<void>) => {
            setSelectedModel(modelId);
            if (updateCallback) {
                await updateCallback({ model_id: modelId });
            }
        },
        []
    );

    const handleThinkingToggle = useCallback(
        async (enabled: boolean, updateCallback?: (updates: any) => Promise<void>) => {
            setThinkingEnabled(enabled);
            if (enabled && !thinkingBudgetTokens) {
                const defaultBudget = Math.floor(maxTokens / 2);
                setThinkingBudgetTokens(defaultBudget);
            }

            if (updateCallback) {
                await updateCallback({
                    thinking_enabled: enabled,
                    thinking_budget_tokens: enabled ? thinkingBudgetTokens || Math.floor(maxTokens / 2) : null,
                });
            }
        },
        [maxTokens, thinkingBudgetTokens]
    );

    const handleMaxTokensChange = useCallback(
        async (tokens: number, updateCallback?: (updates: any) => Promise<void>) => {
            setMaxTokens(tokens);
            let newBudget = thinkingBudgetTokens;
            if (thinkingBudgetTokens && thinkingBudgetTokens >= tokens) {
                newBudget = Math.floor(tokens / 2);
                setThinkingBudgetTokens(newBudget);
            }

            if (updateCallback) {
                await updateCallback({
                    max_tokens: tokens,
                    thinking_budget_tokens: newBudget,
                });
            }
        },
        [thinkingBudgetTokens]
    );

    const handleBudgetChange = useCallback(
        async (budget: number | null, updateCallback?: (updates: any) => Promise<void>) => {
            setThinkingBudgetTokens(budget);
            if (updateCallback) {
                await updateCallback({ thinking_budget_tokens: budget });
            }
        },
        []
    );

    const refreshModels = useCallback(async () => {
        try {
            const data = await fetchAllModels();
            setAvailableProviders(data.providers);
            return data.providers;
        } catch (err) {
            console.error("Failed to refresh models:", err);
            throw err;
        }
    }, []);

    return {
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
    };
}