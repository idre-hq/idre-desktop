import { useRef, useEffect } from "react";
import { Settings2, Check, X, Brain } from "lucide-react";
import { LocalConversation } from "../../db";

interface ChatHeaderProps {
    currentChat: LocalConversation | undefined;
    isEditing: boolean;
    editTitle: string;
    providerDisplayName: string;
    modelDisplayName: string;
    thinkingEnabled: boolean;
    isAnthropicProvider: boolean;
    onStartEdit: () => void;
    onSaveEdit: () => void;
    onCancelEdit: () => void;
    onEditChange: (value: string) => void;
    onToggleModelSelector: () => void;
}

export function ChatHeader({
                               currentChat,
                               isEditing,
                               editTitle,
                               providerDisplayName,
                               modelDisplayName,
                               thinkingEnabled,
                               isAnthropicProvider,
                               onStartEdit,
                               onSaveEdit,
                               onCancelEdit,
                               onEditChange,
                               onToggleModelSelector,
                           }: ChatHeaderProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            onSaveEdit();
        } else if (e.key === "Escape") {
            e.preventDefault();
            onCancelEdit();
        }
    };

    return (
        <header className="chat-header">
            <div className="header-info">
                <div className="header-title-row">
                    {isEditing ? (
                        <div className="header-title-edit">
                            <input
                                ref={inputRef}
                                type="text"
                                value={editTitle}
                                onChange={(e) => onEditChange(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onBlur={onSaveEdit}
                                className="header-title-input"
                            />
                            <button onClick={onSaveEdit} className="header-title-btn save" title="Save">
                                <Check size={14} />
                            </button>
                            <button onClick={onCancelEdit} className="header-title-btn cancel" title="Cancel">
                                <X size={14} />
                            </button>
                        </div>
                    ) : (
                        <>
                            <h3
                                onClick={() => currentChat && onStartEdit()}
                                className="header-title-clickable"
                                title="Click to rename"
                            >
                                {currentChat?.title}
                            </h3>
                            {thinkingEnabled && isAnthropicProvider && (
                                <span className="badge thinking">
                  <Brain size={11} /> Thinking
                </span>
                            )}
                        </>
                    )}
                </div>
                <div className="model-badges">
                    <span className="badge provider">{providerDisplayName}</span>
                    <span className="badge">{modelDisplayName}</span>
                </div>
            </div>
            <button
                className="settings-btn"
                onClick={onToggleModelSelector}
                title="Change Provider/Model"
            >
                <Settings2 size={20} />
            </button>
        </header>
    );
}