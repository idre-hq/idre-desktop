import { Plus } from "lucide-react";

interface NewChatButtonProps {
    onClick: () => void;
}

export function NewChatButton({ onClick }: NewChatButtonProps) {
    return (
        <button onClick={onClick} className="new-chat-btn">
            <Plus size={18} /> New Chat
        </button>
    );
}