import { memo, useState, useCallback } from "react";
import { Sparkles, User as UserIcon, Brain, Coins, Copy, Check, Loader2, Trash2 } from "lucide-react";
import { MarkdownRenderer } from "../../MarkdownRenderer.tsx";
import { LocalMessage } from "../../db.ts";

interface MessageItemProps {
    message: LocalMessage;
    isStreaming: boolean;
    isTempMessage: boolean;
    searchQuery?: string;
    onDelete: (id: string, cost?: number) => void;
}

export const MessageItem = memo(function MessageItem({
                                                         message,
                                                         isStreaming,
                                                         isTempMessage,
                                                         searchQuery,
                                                     onDelete
                                                     }: MessageItemProps) {
    const [copied, setCopied] = useState(false);
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

    const isWaitingForAnything =
        isStreaming &&
        isTempMessage &&
        !message.content &&
        !message.thinking_content;

    const isGenerating = isStreaming && isTempMessage;

    // Helper to format cost
    const formatCost = (val: number) => {
        if (val === 0) return "0.00";
        if (val < 0.01) return val.toFixed(6);
        return val.toFixed(4);
    };

    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(message.content);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error("Failed to copy:", err);
        }
    }, [message.content]);

    const handleDeleteClick = useCallback(() => {
        if (isConfirmingDelete) {
            // Second click - execute deletion
            onDelete(message.id, message.cost);
            setIsConfirmingDelete(false);
        } else {
            // First click - enter confirming state
            setIsConfirmingDelete(true);
            // Reset after 3 seconds if no second click
            setTimeout(() => {
                setIsConfirmingDelete(false);
            }, 3000);
        }
    }, [isConfirmingDelete, onDelete, message.id, message.cost]);

    // Don't allow deleting temporary/streaming messages
    const canDelete = !isTempMessage && message.id !== "temp-ai-id";

    return (
        <div className={`message ${message.role}`} id={`msg-${message.id}`}>
            <div className="message-avatar">
                {message.role === "assistant" ? <Sparkles size={16} /> : <UserIcon size={16} />}
            </div>

            <div className="message-content-wrapper">
                {message.role === "assistant" && message.thinking_content && (
                    <details className="thinking-accordion" open={isStreaming && isTempMessage}>
                        <summary className="thinking-summary">
                            <Brain size={14} />
                            <span>Thought Process</span>
                        </summary>
                        <div className="thinking-body">
                            {message.thinking_content}
                            {isStreaming && isTempMessage && !message.content && (
                                <span className="cursor-blink" />
                            )}
                        </div>
                    </details>
                )}

                {/* Main Content */}
                <div className="message-content">
                    {isWaitingForAnything ? (
                        <div className="typing-indicator">
                            <div className="typing-dot"></div>
                            <div className="typing-dot"></div>
                            <div className="typing-dot"></div>
                        </div>
                    ) : (
                        <>
                            {message.role === "assistant" ? (
                                <MarkdownRenderer
                                    content={message.content}
                                    searchQuery={searchQuery}
                                />
                            ) : (
                                <MarkdownRenderer
                                    content={message.content}
                                    searchQuery={searchQuery}
                                />
                            )}

                            {/* Generating Indicator - shows while streaming */}
                            {isGenerating && (
                                <span className="generating-indicator">
                                    <span className="generating-dot"></span>
                                    <span className="generating-dot"></span>
                                    <span className="generating-dot"></span>
                                </span>
                            )}
                        </>
                    )}
                </div>

                <div className="message-metrics">
                    <div className="message-metrics-left">
                        {message.role === "assistant" && (
                            <>
                                <span className="message-metrics-item" title="Input Tokens (Context)">
                                    <span>In:</span>
                                    <strong>{message.input_tokens || 0}</strong>
                                </span>
                                <span className="message-metrics-item" title="Output Tokens (Generated)">
                                    <span>Out:</span>
                                    <strong>{message.output_tokens || 0}</strong>
                                </span>
                                {(message.cost !== undefined && message.cost !== null) && (
                                    <span className="cost-badge" title={`Exact cost: $${message.cost}`}>
                                        <Coins size={10} />
                                        ${formatCost(message.cost)}
                                    </span>
                                )}

                                {/* Streaming status badge */}
                                {isGenerating && (
                                    <span className="streaming-badge">
                                        <Loader2 size={10} className="animate-spin" />
                                        generating...
                                    </span>
                                )}
                            </>
                        )}
                    </div>

                    <div className="message-actions">
                        <button
                            onClick={handleCopy}
                            className={`copy-message-btn ${copied ? 'copied' : ''}`}
                            title={copied ? "Copied!" : "Copy message"}
                        >
                            {copied ? <Check size={12} /> : <Copy size={12} />}
                            <span>{copied ? "Copied!" : "Copy"}</span>
                        </button>

                        {canDelete && (
                            <button
                                onClick={handleDeleteClick}
                                className={`delete-message-btn ${isConfirmingDelete ? 'confirming' : ''}`}
                                title={isConfirmingDelete ? "Click again to confirm delete" : "Delete message"}
                            >
                                <Trash2 size={12} />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}, (prevProps, nextProps) => {
    if (prevProps.searchQuery !== nextProps.searchQuery) return false;
    if (prevProps.isTempMessage && nextProps.isTempMessage) {
        return false;
    }
    return (
        prevProps.message.id === nextProps.message.id &&
        prevProps.message.content === nextProps.message.content &&
        prevProps.message.thinking_content === nextProps.message.thinking_content &&
        prevProps.message.input_tokens === nextProps.message.input_tokens &&
        prevProps.message.output_tokens === nextProps.message.output_tokens &&
        prevProps.message.cost === nextProps.message.cost &&
        prevProps.isStreaming === nextProps.isStreaming
    );
});