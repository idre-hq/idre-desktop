import { X, BrainCircuit } from "lucide-react";

interface SettingsModalProps {
    apiKeyInput: string;
    onApiKeyChange: (value: string) => void;
    onSave: () => void;
    onCancel: () => void;
    onOpenModelManager?: () => void;
}

export function SettingsModal({
                                  apiKeyInput,
                                  onApiKeyChange,
                                  onSave,
                                  onCancel,
                                  onOpenModelManager,
                              }: SettingsModalProps) {
    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal-content settings-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Settings</h3>
                    <button className="modal-close-btn" onClick={onCancel}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="settings-section">
                        <label htmlFor="api-key">API Key</label>
                        <p className="settings-hint">
                            Enter your API key to access the chat backend. The key will be stored locally in your browser.
                        </p>
                        <input
                            id="api-key"
                            type="password"
                            className="settings-input"
                            value={apiKeyInput}
                            onChange={(e) => onApiKeyChange(e.target.value)}
                            placeholder="Enter your API key..."
                        />
                    </div>

                    {onOpenModelManager && (
                        <div className="settings-section">
                            <label>Custom Models</label>
                            <p className="settings-hint">
                                Add, edit, or remove custom AI models for any provider.
                            </p>
                            <button 
                                className="btn btn-secondary"
                                onClick={() => {
                                    onCancel(); // Close settings first
                                    onOpenModelManager();
                                }}
                            >
                                <BrainCircuit size={16} />
                                Manage Custom Models
                            </button>
                        </div>
                    )}

                    <div className="settings-actions">
                        <button className="btn btn-primary" onClick={onSave}>
                            Save
                        </button>
                        <button className="btn btn-secondary" onClick={onCancel}>
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}