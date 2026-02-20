import { Sparkles } from "lucide-react";
import { ModelInfo } from "../../types";

interface EmptyStateProps {
    availableProviders: { [key: string]: ModelInfo[] };
}

export function EmptyState({ availableProviders }: EmptyStateProps) {
    return (
        <div className="empty-state">
            <div className="empty-state-icon">
                <Sparkles size={36} />
            </div>
            <h2>Welcome to IDRE Chat</h2>
            <p>
                Multi-provider AI chat supporting Claude, GPT, Gemini, Moonshot, and OpenRouter.
                Your conversations are stored locally for privacy.
            </p>
            <div className="empty-state-providers">
                <h3>Available Providers:</h3>
                <div className="provider-grid">
                    {Object.entries(availableProviders).map(([provider, models]) => (
                        <div key={provider} className="provider-card">
                            <strong>{provider.charAt(0).toUpperCase() + provider.slice(1)}</strong>
                            <span>{models.length} models</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="empty-state-hint">
                Click <code>New Chat</code> in the sidebar to begin
            </div>
        </div>
    );
}