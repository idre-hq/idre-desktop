import { useRef, useEffect } from "react";
import { MessageSquare, Check, X, Trash2 } from "lucide-react";
import { LocalConversation } from "../../db";

interface ConversationItemProps {
    conversation: LocalConversation;
    isActive: boolean;
    isEditing: boolean;
    editTitle: string;
    onSelect: () => void;
    onDelete: (e: React.MouseEvent) => void;
    onStartEdit: (e: React.MouseEvent) => void;
    onSaveEdit: () => void;
    onCancelEdit: () => void;
    onEditChange: (value: string) => void;
    onEditKeyDown: (e: React.KeyboardEvent) => void;
}

export function ConversationItem({
                                     conversation,
                                     isActive,
                                     isEditing,
                                     editTitle,
                                     onSelect,
                                     onDelete,
                                     onStartEdit,
                                     onSaveEdit,
                                     onCancelEdit,
                                     onEditChange,
                                     onEditKeyDown,
                                 }: ConversationItemProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    const formatCost = (cost: number | undefined) => {
        if (cost === undefined || cost === null) return null;
        if (cost === 0) return "$0.00";
        if (cost < 1) return `$${cost.toFixed(4)}`;
        return `$${cost.toFixed(2)}`;
    };

    const costDisplay = formatCost(conversation.total_cost);
    const hasThinking = Boolean(conversation.thinking_enabled);
    const provider = conversation.provider || "openrouter";

    return (
        <div
            onClick={onSelect}
            className={`conv-item ${isActive ? "active" : ""}`}
        >
            <div className="conv-item-inner">
                <div className="conv-item-icon">
                    <MessageSquare size={16} />
                </div>
                <div className="conv-item-text">
                    {isEditing ? (
                        <div className="conv-title-edit">
                            <input
                                ref={inputRef}
                                type="text"
                                value={editTitle}
                                onChange={(e) => onEditChange(e.target.value)}
                                onKeyDown={onEditKeyDown}
                                onBlur={onSaveEdit}
                                onClick={(e) => e.stopPropagation()}
                                className="conv-title-input"
                            />
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSaveEdit();
                                }}
                                className="conv-title-btn save"
                                title="Save"
                            >
                                <Check size={12} />
                            </button>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onCancelEdit();
                                }}
                                className="conv-title-btn cancel"
                                title="Cancel"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ) : (
                        <>
                            <div
                                className="conv-title"
                                onDoubleClick={onStartEdit}
                                title="Double-click to rename"
                            >
                                {conversation.title}
                            </div>
                            <div className="conv-meta">
                                <span>{provider}</span>
                                {hasThinking && <span>• Thinking</span>}
                                {costDisplay && <span className="conv-cost">{costDisplay}</span>}
                            </div>
                        </>
                    )}
                </div>
            </div>
            {!isEditing && (
                <button onClick={onDelete} className="delete-chat-btn" title="Delete chat">
                    <Trash2 size={14} />
                </button>
            )}
        </div>
    );
}