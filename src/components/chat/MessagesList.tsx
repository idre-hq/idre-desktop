import { useRef, useState, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { LocalMessage } from "../../db";
import { MessageItem } from "./MessageItem.tsx";

interface MessagesListProps {
    messages: LocalMessage[];
    isStreaming: boolean;
    searchQuery?: string;
    messagesEndRef?: React.RefObject<HTMLDivElement | null>;
    onDeleteMessage: (id: string, cost?: number) => void;
}

export function MessagesList({ messages, isStreaming, searchQuery, messagesEndRef, onDeleteMessage }: MessagesListProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [showScrollButton, setShowScrollButton] = useState(false);

    // Detect scroll position
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleScroll = () => {
            const { scrollTop, scrollHeight, clientHeight } = container;
            // Show button if scrolled up more than 100px from bottom
            const isScrolledUp = scrollHeight - scrollTop - clientHeight > 100;
            setShowScrollButton(isScrolledUp);
        };

        container.addEventListener('scroll', handleScroll);
        // Check initial position
        handleScroll();

        return () => container.removeEventListener('scroll', handleScroll);
    }, []);

    // Scroll to bottom function
    const scrollToBottom = () => {
        containerRef.current?.scrollTo({
            top: containerRef.current.scrollHeight,
            behavior: 'smooth'
        });
    };

    // Auto-hide button when streaming and new content arrives (optional UX improvement)
    useEffect(() => {
        if (isStreaming && containerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
            const isNearBottom = scrollHeight - scrollTop - clientHeight < 200;
            if (isNearBottom) {
                setShowScrollButton(false);
            }
        }
    }, [messages, isStreaming]);

    return (
        <div className="messages-container" ref={containerRef}>
            {messages.map((msg, idx) => (
                <MessageItem
                    key={msg.id || idx}
                    message={msg}
                    isStreaming={isStreaming}
                    isTempMessage={msg.id === "temp-ai-id"}
                    searchQuery={searchQuery}
                    onDelete={onDeleteMessage}
                />
            ))}

            {/* This div MUST be inside the scroll container for auto-scroll to work */}
            {messagesEndRef && <div ref={messagesEndRef} />}

            {showScrollButton && messages.length > 0 && (
                <button
                    className="scroll-to-bottom-btn"
                    onClick={scrollToBottom}
                    title="Scroll to bottom"
                >
                    <ChevronDown size={20} />
                </button>
            )}
        </div>
    );
}