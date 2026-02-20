import { ModelInfo } from "../../types";

interface ModelSelectorProps {
    selectedProvider: string;
    selectedModel: string;
    availableProviders: { [key: string]: ModelInfo[] };
    currentModels: ModelInfo[];
    thinkingEnabled: boolean;
    maxTokens: number;
    thinkingBudgetTokens: number | null;
    isAnthropicProvider: boolean;
    onProviderChange: (provider: string) => void;
    onModelChange: (model: string) => void;
    onThinkingToggle: (enabled: boolean) => void;
    onMaxTokensChange: (tokens: number) => void;
    onBudgetChange: (budget: number | null) => void;
}

export function ModelSelector({
                                  selectedProvider,
                                  selectedModel,
                                  availableProviders,
                                  currentModels,
                                  thinkingEnabled,
                                  maxTokens,
                                  thinkingBudgetTokens,
                                  isAnthropicProvider,
                                  onProviderChange,
                                  onModelChange,
                                  onThinkingToggle,
                                  onMaxTokensChange,
                                  onBudgetChange,
                              }: ModelSelectorProps) {
    return (
        <div className="model-selector-panel">
            <div className="selector-group">
                <label>Provider</label>
                <select
                    className="provider-select"
                    value={selectedProvider}
                    onChange={(e) => onProviderChange(e.target.value)}
                >
                    {Object.keys(availableProviders).map((provider) => (
                        <option key={provider} value={provider}>
                            {provider.charAt(0).toUpperCase() + provider.slice(1)}
                        </option>
                    ))}
                </select>
            </div>

            <div className="selector-group">
                <label>Model</label>
                <select
                    className="model-select"
                    value={selectedModel}
                    onChange={(e) => onModelChange(e.target.value)}
                >
                    {currentModels.map((model) => (
                        <option key={model.id} value={model.id}>
                            {model.name}
                            {model.context_length && ` (${(model.context_length / 1000).toFixed(0)}K)`}
                        </option>
                    ))}
                </select>
            </div>

            {/* Max Tokens control for ALL providers */}
            <div className="selector-group">
                <label>Max Tokens</label>
                <div className="thinking-input-wrapper">
                    <input
                        type="number"
                        className="thinking-input"
                        value={maxTokens}
                        onChange={(e) => onMaxTokensChange(parseInt(e.target.value) || 4096)}
                        min={1024}
                        max={200000}
                        step={1024}
                    />
                </div>
                <span className="thinking-hint">Maximum response length (1K - 200K)</span>
            </div>

            {isAnthropicProvider && (
                <div className="selector-group thinking-section">
                    <div className="thinking-toggle">
                        <input
                            type="checkbox"
                            id="thinking-enabled"
                            checked={thinkingEnabled}
                            onChange={(e) => onThinkingToggle(e.target.checked)}
                        />
                        <label htmlFor="thinking-enabled">Enable Extended Thinking</label>
                    </div>

                    {thinkingEnabled && (
                        <div className="thinking-controls">
                            <div className="thinking-input-group">
                                <label>Thinking Budget</label>
                                <div className="thinking-input-wrapper">
                                    <input
                                        type="number"
                                        className="thinking-input"
                                        value={thinkingBudgetTokens || ""}
                                        onChange={(e) => onBudgetChange(parseInt(e.target.value) || null)}
                                        min={0}
                                        max={maxTokens - 1024}
                                        step={1024}
                                        placeholder="Auto"
                                    />
                                </div>
                                <span className="thinking-hint">Tokens for reasoning (must be less than max tokens)</span>
                            </div>

                            {thinkingBudgetTokens && thinkingBudgetTokens >= maxTokens && (
                                <div className="thinking-warning">
                                    ⚠️ Thinking budget must be less than max tokens
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}