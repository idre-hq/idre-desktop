// src/ChatInput.tsx
import { useState, FormEvent, useCallback, memo } from "react";
import { Send, Square } from "lucide-react";

interface ChatInputProps {
    onSubmit: (content: string) => void;
    onStop: () => void;
    isStreaming: boolean;
    placeholder: string;
}

export const ChatInput = memo(function ChatInput({
                                                     onSubmit,
                                                     onStop,
                                                     isStreaming,
                                                     placeholder
                                                 }: ChatInputProps) {
    const [input, setInput] = useState("");

    const adjustTextareaHeight = useCallback((el: HTMLTextAreaElement) => {
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }, []);

    const handleSubmit = useCallback((e: FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isStreaming) return;

        onSubmit(input);
        setInput("");

        const textarea = document.querySelector('.chat-input') as HTMLTextAreaElement;
        if (textarea) textarea.style.height = 'auto';
    }, [input, isStreaming, onSubmit]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e as unknown as FormEvent);
        }
    }, [handleSubmit]);

    return (
        <div className="input-area">
            <form onSubmit={handleSubmit} className="input-form">
                <textarea
                    className="chat-input"
                    value={input}
                    onChange={(e) => {
                        setInput(e.target.value);
                        adjustTextareaHeight(e.target);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder={placeholder}
                    disabled={isStreaming}
                    rows={1}
                />
                {isStreaming ? (
                    <button
                        type="button"
                        className="send-btn stop-btn"
                        onClick={onStop}
                        title="Stop generation"
                    >
                        <Square size={20} fill="currentColor" />
                    </button>
                ) : (
                    <button
                        type="submit"
                        className="send-btn"
                        disabled={!input.trim()}
                    >
                        <Send size={20} />
                    </button>
                )}
            </form>
        </div>
    );
});