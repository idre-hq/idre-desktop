import { useState, useEffect, useCallback } from "react";
import { X, Plus, Edit2, Trash2, Save, ChevronDown, ChevronUp, BrainCircuit } from "lucide-react";
import { AIModel, AIModelCreate } from "../../types";
import { fetchCustomModels, createCustomModel, updateCustomModel, deleteCustomModel } from "../../api";

interface ModelManagerModalProps {
    availableProviders: string[];
    onClose: () => void;
    onModelsChanged: () => void;
}

const PROVIDER_OPTIONS = [
    { value: "openrouter", label: "OpenRouter" },
    { value: "anthropic", label: "Anthropic" },
    { value: "openai", label: "OpenAI" },
    { value: "gemini", label: "Google Gemini" },
    { value: "moonshot", label: "Moonshot (Kimi)" },
];

export function ModelManagerModal({ availableProviders, onClose, onModelsChanged }: ModelManagerModalProps) {
    const [models, setModels] = useState<AIModel[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedModel, setExpandedModel] = useState<string | null>(null);
    const [isCreating, setIsCreating] = useState(false);
    const [editingModel, setEditingModel] = useState<string | null>(null);

    // Form state for creating/editing
    const [formData, setFormData] = useState<AIModelCreate>({
        provider: "openrouter",
        model_id: "",
        name: "",
        context_length: undefined,
        input_price: undefined,
        output_price: undefined,
        supports_thinking: false,
        max_tokens: undefined,
        extra_metadata: "",
        is_active: true,
    });

    const loadModels = useCallback(async () => {
        try {
            setIsLoading(true);
            const data = await fetchCustomModels();
            setModels(data);
            setError(null);
        } catch (err: any) {
            setError(err.message || "Failed to load models");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadModels();
    }, [loadModels]);

    const resetForm = () => {
        setFormData({
            provider: "openrouter",
            model_id: "",
            name: "",
            context_length: undefined,
            input_price: undefined,
            output_price: undefined,
            supports_thinking: false,
            max_tokens: undefined,
            extra_metadata: "",
            is_active: true,
        });
    };

    const handleCreate = async () => {
        try {
            if (!formData.model_id.trim() || !formData.name.trim()) {
                setError("Model ID and Name are required");
                return;
            }
            await createCustomModel(formData);
            await loadModels();
            onModelsChanged();
            setIsCreating(false);
            resetForm();
            setError(null);
        } catch (err: any) {
            setError(err.message || "Failed to create model");
        }
    };

    const handleUpdate = async (modelId: string) => {
        try {
            const updates: Partial<AIModelCreate> = {
                name: formData.name,
                context_length: formData.context_length,
                input_price: formData.input_price,
                output_price: formData.output_price,
                supports_thinking: formData.supports_thinking,
                max_tokens: formData.max_tokens,
                extra_metadata: formData.extra_metadata,
                is_active: formData.is_active,
            };
            await updateCustomModel(modelId, updates);
            await loadModels();
            onModelsChanged();
            setEditingModel(null);
            setError(null);
        } catch (err: any) {
            setError(err.message || "Failed to update model");
        }
    };

    const handleDelete = async (modelId: string) => {
        if (!confirm("Are you sure you want to delete this model?")) return;
        try {
            await deleteCustomModel(modelId);
            await loadModels();
            onModelsChanged();
            setError(null);
        } catch (err: any) {
            setError(err.message || "Failed to delete model");
        }
    };

    const startEditing = (model: AIModel) => {
        setEditingModel(model.id);
        setFormData({
            provider: model.provider,
            model_id: model.model_id,
            name: model.name,
            context_length: model.context_length,
            input_price: model.input_price,
            output_price: model.output_price,
            supports_thinking: model.supports_thinking || false,
            max_tokens: model.max_tokens,
            extra_metadata: model.extra_metadata || "",
            is_active: model.is_active ?? true,
        });
        setExpandedModel(model.id);
    };

    const getProviderLabel = (provider: string) => {
        return PROVIDER_OPTIONS.find(p => p.value === provider)?.label || provider;
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content model-manager-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Manage Custom Models</h2>
                    <button className="icon-button" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-body">
                    {error && (
                        <div className="error-banner">
                            {error}
                            <button onClick={() => setError(null)}>×</button>
                        </div>
                    )}

                    <div className="model-manager-actions">
                        <button 
                            className="primary-button"
                            onClick={() => {
                                setIsCreating(true);
                                resetForm();
                                setEditingModel(null);
                            }}
                        >
                            <Plus size={16} />
                            Add New Model
                        </button>
                    </div>

                    {isCreating && (
                        <div className="model-form-card">
                            <h3>Create New Model</h3>
                            <ModelForm 
                                formData={formData}
                                setFormData={setFormData}
                                availableProviders={availableProviders}
                            />
                            <div className="form-actions">
                                <button className="secondary-button" onClick={() => setIsCreating(false)}>
                                    Cancel
                                </button>
                                <button className="primary-button" onClick={handleCreate}>
                                    <Save size={16} />
                                    Create Model
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="models-list">
                        <h3>Your Custom Models ({models.length})</h3>
                        
                        {isLoading ? (
                            <div className="loading-state">Loading models...</div>
                        ) : models.length === 0 ? (
                            <div className="empty-state">
                                <p>No custom models yet.</p>
                                <p>Click "Add New Model" to create your first custom model.</p>
                            </div>
                        ) : (
                            models.map(model => (
                                <div 
                                    key={model.id} 
                                    className={`model-card ${expandedModel === model.id ? 'expanded' : ''} ${!model.is_active ? 'inactive' : ''}`}
                                >
                                    <div 
                                        className="model-card-header"
                                        onClick={() => setExpandedModel(expandedModel === model.id ? null : model.id)}
                                    >
                                        <div className="model-info">
                                            <span className="model-name">{model.name}</span>
                                            <span className="model-provider">{getProviderLabel(model.provider)}</span>
                                            {model.supports_thinking && (
                                                <span className="thinking-badge" title="Supports thinking/reasoning">
                                                    <BrainCircuit size={12} />
                                                </span>
                                            )}
                                            {!model.is_active && <span className="inactive-badge">Inactive</span>}
                                        </div>
                                        <div className="model-actions">
                                            <button 
                                                className="icon-button small"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    startEditing(model);
                                                }}
                                                title="Edit"
                                            >
                                                <Edit2 size={14} />
                                            </button>
                                            <button 
                                                className="icon-button small danger"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(model.id);
                                                }}
                                                title="Delete"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                            {expandedModel === model.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </div>
                                    </div>

                                    {expandedModel === model.id && (
                                        <div className="model-card-body">
                                            {editingModel === model.id ? (
                                                <>
                                                    <ModelForm 
                                                        formData={formData}
                                                        setFormData={setFormData}
                                                        availableProviders={availableProviders}
                                                        isEditing
                                                    />
                                                    <div className="form-actions">
                                                        <button 
                                                            className="secondary-button"
                                                            onClick={() => {
                                                                setEditingModel(null);
                                                                resetForm();
                                                            }}
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button 
                                                            className="primary-button"
                                                            onClick={() => handleUpdate(model.id)}
                                                        >
                                                            <Save size={16} />
                                                            Save Changes
                                                        </button>
                                                    </div>
                                                </>
                                            ) : (
                                                <ModelDetails model={model} />
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Sub-component for the form
interface ModelFormProps {
    formData: AIModelCreate;
    setFormData: (data: AIModelCreate) => void;
    availableProviders?: string[];
    isEditing?: boolean;
}

function ModelForm({ formData, setFormData, isEditing }: ModelFormProps) {
    const updateField = <K extends keyof AIModelCreate>(field: K, value: AIModelCreate[K]) => {
        setFormData({ ...formData, [field]: value });
    };

    return (
        <div className="model-form">
            <div className="form-row">
                <div className="form-group">
                    <label>Provider *</label>
                    <select 
                        value={formData.provider}
                        onChange={e => updateField('provider', e.target.value)}
                        disabled={isEditing}
                    >
                        {PROVIDER_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
                <div className="form-group">
                    <label>Model ID *</label>
                    <input 
                        type="text"
                        placeholder="e.g., anthropic/claude-3-haiku"
                        value={formData.model_id}
                        onChange={e => updateField('model_id', e.target.value)}
                        disabled={isEditing}
                    />
                    <small>The actual model identifier used in API calls</small>
                </div>
            </div>

            <div className="form-group">
                <label>Display Name *</label>
                <input 
                    type="text"
                    placeholder="e.g., Claude 3 Haiku"
                    value={formData.name}
                    onChange={e => updateField('name', e.target.value)}
                />
            </div>

            <div className="form-row">
                <div className="form-group">
                    <label>Context Length</label>
                    <input 
                        type="number"
                        placeholder="e.g., 200000"
                        value={formData.context_length || ''}
                        onChange={e => updateField('context_length', e.target.value ? parseInt(e.target.value) : undefined)}
                    />
                    <small>Maximum tokens in context window</small>
                </div>
                <div className="form-group">
                    <label>Max Output Tokens</label>
                    <input 
                        type="number"
                        placeholder="e.g., 4096"
                        value={formData.max_tokens || ''}
                        onChange={e => updateField('max_tokens', e.target.value ? parseInt(e.target.value) : undefined)}
                    />
                </div>
            </div>

            <div className="form-row">
                <div className="form-group">
                    <label>Input Price ($/1M tokens)</label>
                    <input 
                        type="number"
                        step="0.01"
                        placeholder="e.g., 0.25"
                        value={formData.input_price || ''}
                        onChange={e => updateField('input_price', e.target.value ? parseFloat(e.target.value) : undefined)}
                    />
                </div>
                <div className="form-group">
                    <label>Output Price ($/1M tokens)</label>
                    <input 
                        type="number"
                        step="0.01"
                        placeholder="e.g., 1.25"
                        value={formData.output_price || ''}
                        onChange={e => updateField('output_price', e.target.value ? parseFloat(e.target.value) : undefined)}
                    />
                </div>
            </div>

            <div className="form-row checkbox-row">
                <label className="checkbox-label">
                    <input 
                        type="checkbox"
                        checked={formData.supports_thinking}
                        onChange={e => updateField('supports_thinking', e.target.checked)}
                    />
                    <span>Supports thinking/reasoning</span>
                </label>
                <label className="checkbox-label">
                    <input 
                        type="checkbox"
                        checked={formData.is_active}
                        onChange={e => updateField('is_active', e.target.checked)}
                    />
                    <span>Active</span>
                </label>
            </div>

            <div className="form-group">
                <label>Extra Metadata (JSON)</label>
                <textarea 
                    placeholder='{"key": "value"}'
                    value={formData.extra_metadata || ''}
                    onChange={e => updateField('extra_metadata', e.target.value)}
                    rows={3}
                />
                <small>Optional JSON metadata for provider-specific settings</small>
            </div>
        </div>
    );
}

// Sub-component for displaying model details
function ModelDetails({ model }: { model: AIModel }) {
    return (
        <div className="model-details">
            <div className="detail-row">
                <span className="detail-label">Model ID:</span>
                <code className="detail-value">{model.model_id}</code>
            </div>
            {model.context_length && (
                <div className="detail-row">
                    <span className="detail-label">Context Length:</span>
                    <span className="detail-value">{model.context_length.toLocaleString()} tokens</span>
                </div>
            )}
            {model.max_tokens && (
                <div className="detail-row">
                    <span className="detail-label">Max Output:</span>
                    <span className="detail-value">{model.max_tokens.toLocaleString()} tokens</span>
                </div>
            )}
            {(model.input_price !== undefined || model.output_price !== undefined) && (
                <div className="detail-row">
                    <span className="detail-label">Pricing:</span>
                    <span className="detail-value">
                        ${model.input_price ?? '?'}/1M in, ${model.output_price ?? '?'}/1M out
                    </span>
                </div>
            )}
            {model.supports_thinking && (
                <div className="detail-row">
                    <span className="detail-label">Features:</span>
                    <span className="detail-value">
                        <span className="feature-tag">Thinking/Reasoning</span>
                    </span>
                </div>
            )}
            {model.extra_metadata && (
                <div className="detail-row">
                    <span className="detail-label">Metadata:</span>
                    <pre className="detail-value metadata">{model.extra_metadata}</pre>
                </div>
            )}
            <div className="detail-row">
                <span className="detail-label">Created:</span>
                <span className="detail-value">{model.created_at ? new Date(model.created_at).toLocaleDateString() : 'N/A'}</span>
            </div>
        </div>
    );
}
