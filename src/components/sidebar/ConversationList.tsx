import { LocalConversation } from "../../db";
import { ConversationItem } from "./ConversationItem";

interface ConversationListProps {
    conversations: LocalConversation[];
    activeConvId: string | null;
    editingConvId: string | null;
    editTitle: string;
    onSelect: (id: string) => void;
    onDelete: (e: React.MouseEvent, id: string) => void;
    onStartEdit: (conv: LocalConversation, e?: React.MouseEvent) => void;
    onSaveEdit: (id: string) => void;
    onCancelEdit: () => void;
    onEditChange: (value: string) => void;
}

export function ConversationList({
                                     conversations,
                                     activeConvId,
                                     editingConvId,
                                     editTitle,
                                     onSelect,
                                     onDelete,
                                     onStartEdit,
                                     onSaveEdit,
                                     onCancelEdit,
                                     onEditChange,
                                 }: ConversationListProps) {
    const handleEditKeyDown = (e: React.KeyboardEvent, convId: string) => {
        if (e.key === "Enter") {
            e.preventDefault();
            onSaveEdit(convId);
        } else if (e.key === "Escape") {
            e.preventDefault();
            onCancelEdit();
        }
    };

    return (
        <div className="conv-list">
            {conversations.map((conv) => (
                <ConversationItem
                    key={conv.id}
                    conversation={conv}
                    isActive={activeConvId === conv.id}
                    isEditing={editingConvId === conv.id}
                    editTitle={editTitle}
                    onSelect={() => onSelect(conv.id)}
                    onDelete={(e) => onDelete(e, conv.id)}
                    onStartEdit={(e) => onStartEdit(conv, e)}
                    onSaveEdit={() => onSaveEdit(conv.id)}
                    onCancelEdit={onCancelEdit}
                    onEditChange={onEditChange}
                    onEditKeyDown={(e) => handleEditKeyDown(e, conv.id)}
                />
            ))}
        </div>
    );
}