import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { fetchAllModels } from "../api";
import { getSetting, setSetting, getModelSettings, saveModelSettings } from "../db";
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

    // Helper to save current model settings
    const saveCurrentModelSettings = useCallback(async () => {
        if (!selectedProvider || !selectedModel) return;

        try {
            await saveModelSettings(selectedProvider, selectedModel, {
                thinking_enabled: thinkingEnabled,
                max_tokens: maxTokens,
                thinking_budget_tokens: thinkingBudgetTokens,
            });
        } catch (err) {
            console.error("Failed to save model settings:", err);
        }
    }, [selectedProvider, selectedModel, thinkingEnabled, maxTokens, thinkingBudgetTokens]);

    // Helper to load model settings for a specific provider/model
    const loadModelSettingsForModel = useCallback(async (provider: string, modelId: string) => {
        try {
            const settings = await getModelSettings(provider, modelId);
            if (settings) {
                setThinkingEnabled(settings.thinking_enabled);
                setMaxTokens(settings.max_tokens);
                setThinkingBudgetTokens(settings.thinking_budget_tokens);
            } else {
                // Use provider-specific defaults if no settings exist
                const providerDefaultMaxTokens = PROVIDER_DEFAULT_MAX_TOKENS[provider] || 4096;
                setThinkingEnabled(false);
                setMaxTokens(providerDefaultMaxTokens);
                setThinkingBudgetTokens(null);
            }
        } catch (err) {
            console.error("Failed to load model settings:", err);
            // Use defaults on error
            const providerDefaultMaxTokens = PROVIDER_DEFAULT_MAX_TOKENS[provider] || 4096;
            setThinkingEnabled(false);
            setMaxTokens(providerDefaultMaxTokens);
            setThinkingBudgetTokens(null);
        }
    }, []);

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
                    // Load saved settings for this model
                    await loadModelSettingsForModel(providerToUse, modelToUse);
                } else {
                    // Set provider-specific default max tokens if no model
                    const providerDefaultMaxTokens = PROVIDER_DEFAULT_MAX_TOKENS[providerToUse] || 4096;
                    setMaxTokens(providerDefaultMaxTokens);
                }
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
            // Save current model settings before switching
            await saveCurrentModelSettings();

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
                // Load saved settings for the new model
                await loadModelSettingsForModel(provider, modelToUse);
            }

            if (updateCallback) {
                await updateCallback({
                    provider,
                    model_id: modelToUse || "",
                });
            }
        },
        [availableProviders, saveCurrentModelSettings, loadModelSettingsForModel]
    );

    const handleModelChange = useCallback(
        async (modelId: string, updateCallback?: (updates: any) => Promise<void>) => {
            // Save current model settings before switching
            await saveCurrentModelSettings();

            setSelectedModel(modelId);
            // Load saved settings for the new model
            await loadModelSettingsForModel(selectedProvider, modelId);

            if (updateCallback) {
                await updateCallback({ model_id: modelId });
            }
        },
        [selectedProvider, saveCurrentModelSettings, loadModelSettingsForModel]
    );

    const handleThinkingToggle = useCallback(
        async (enabled: boolean, updateCallback?: (updates: any) => Promise<void>) => {
            setThinkingEnabled(enabled);
            let newBudget = thinkingBudgetTokens;
            if (enabled && !thinkingBudgetTokens) {
                newBudget = Math.floor(maxTokens / 2);
                setThinkingBudgetTokens(newBudget);
            }

            // Save settings after state update
            await saveModelSettings(selectedProvider, selectedModel, {
                thinking_enabled: enabled,
                max_tokens: maxTokens,
                thinking_budget_tokens: enabled ? newBudget || Math.floor(maxTokens / 2) : null,
            });

            if (updateCallback) {
                await updateCallback({
                    thinking_enabled: enabled,
                    thinking_budget_tokens: enabled ? newBudget || Math.floor(maxTokens / 2) : null,
                });
            }
        },
        [selectedProvider, selectedModel, maxTokens, thinkingBudgetTokens]
    );

    const handleMaxTokensChange = useCallback(
        async (tokens: number, updateCallback?: (updates: any) => Promise<void>) => {
            setMaxTokens(tokens);
            let newBudget = thinkingBudgetTokens;
            if (thinkingBudgetTokens && thinkingBudgetTokens >= tokens) {
                newBudget = Math.floor(tokens / 2);
                setThinkingBudgetTokens(newBudget);
            }

            // Save settings after state update
            await saveModelSettings(selectedProvider, selectedModel, {
                thinking_enabled: thinkingEnabled,
                max_tokens: tokens,
                thinking_budget_tokens: newBudget,
            });

            if (updateCallback) {
                await updateCallback({
                    max_tokens: tokens,
                    thinking_budget_tokens: newBudget,
                });
            }
        },
        [selectedProvider, selectedModel, thinkingEnabled, thinkingBudgetTokens]
    );

    const handleBudgetChange = useCallback(
        async (budget: number | null, updateCallback?: (updates: any) => Promise<void>) => {
            setThinkingBudgetTokens(budget);

            // Save settings after state update
            await saveModelSettings(selectedProvider, selectedModel, {
                thinking_enabled: thinkingEnabled,
                max_tokens: maxTokens,
                thinking_budget_tokens: budget,
            });

            if (updateCallback) {
                await updateCallback({ thinking_budget_tokens: budget });
            }
        },
        [selectedProvider, selectedModel, thinkingEnabled, maxTokens]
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